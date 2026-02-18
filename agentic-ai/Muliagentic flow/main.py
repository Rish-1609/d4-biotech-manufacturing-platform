"""
Multi-Agent Data Platform - Main FastAPI Application
Chat-based frontend with a Planning Agent that routes to specialist agents.
Features: Memory (short/long-term), Chat History, Undo, Feedback/Reinforcement.
"""

import os
import sys
import uuid
import json
import threading
import shutil
from datetime import datetime
from typing import Optional, List

from fastapi import FastAPI, UploadFile, File, Form, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Ensure project root is in path
sys.path.insert(0, os.path.dirname(__file__))

load_dotenv()

import data_store
from generate_samples import generate_all_samples
from agents.orchestrator import run_pipeline, CancelledError
from cost_tracker import get_tracker as _get_cost_tracker
from memory import SessionManager, UndoManager, FeedbackManager, get_context_for_planning

# ─── App Setup ───────────────────────────────────────────────────────
app = FastAPI(title="Multi-Agent Data Platform")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Ensure directories exist
for d in ["uploads", "outputs", "sample_data", "static", "memory_store"]:
    os.makedirs(d, exist_ok=True)

app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")
app.mount("/static", StaticFiles(directory="static"), name="static")

# ─── In-memory task tracking ────────────────────────────────────────
task_progress = {}
cancelled_tasks: set = set()   # task_ids that the user has cancelled

# ─── Approval gate tracking ─────────────────────────────────────────
# Maps task_id → { "event": threading.Event, "agent": str, "instruction": str, "approved": bool|None }
pending_approvals: dict = {}


# ─── Request Models ─────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    model: str = "gpt-4.1-mini"
    session_id: Optional[str] = None


class FeedbackRequest(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: str = ""
    agents_used: List[str] = []
    user_query: str = ""
    session_id: str = ""


class ApprovalRequest(BaseModel):
    approved: bool


# ═══════════════════════════════════════════════════════════════════
# CORE ENDPOINTS
# ═══════════════════════════════════════════════════════════════════

@app.get("/", response_class=HTMLResponse)
def serve_index():
    template_path = os.path.join("templates", "index.html")
    if os.path.exists(template_path):
        with open(template_path, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    return HTMLResponse(content="<h1>D4 Multi-Agent Platform</h1><p>API running on /api</p>")


@app.get("/api")
def health_check():
    return {
        "status": "ok",
        "agents": [
            "planning", "ingestion", "analysis", "profiling", "visualization",
            "mapping", "reconciliation", "email", "calendar", "document",
            "forecasting", "web", "snowflake", "databricks", "tableau",
            "powerbi", "reflection", "reporting", "screen",
            "data_loader", "reinforcement", "transform",
            "slack", "teams", "whatsapp", "discord", "twilio_sms", "telegram",
            "hubspot", "salesforce", "pipedrive",
            "aws_s3", "google_drive", "dropbox",
            "google_sheets", "notion", "confluence",
            "mongodb", "bigquery", "mysql_db", "pinecone",
            "jira", "stripe", "mcp",
            "razorpay", "quickbooks", "plaid", "xero",
            "azure_iot", "opcua",
            "ai_test", "ai_fix",
        ],
        "features": ["memory", "history", "undo", "feedback", "db_tables", "cancel", "approval", "tracker"],
    }


# ═══════════════════════════════════════════════════════════════════
# DATASET ENDPOINTS
# ═══════════════════════════════════════════════════════════════════

@app.get("/api/datasets")
def get_datasets():
    """Return all loaded datasets metadata."""
    return {"datasets": data_store.list_datasets()}


@app.get("/api/datasets/{name}")
def get_dataset_preview(name: str, rows: int = 20):
    """Return preview of a specific dataset."""
    df = data_store.get_dataset(name)
    if df is None:
        return {"error": f"Dataset '{name}' not found."}
    return {
        "name": name,
        "rows": len(df),
        "columns": list(df.columns),
        "preview": df.head(rows).to_dict(orient="records"),
    }


# ═══════════════════════════════════════════════════════════════════
# FILE UPLOAD (Does NOT auto-process — user adds prompt separately)
# ═══════════════════════════════════════════════════════════════════

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a data file. Returns metadata ONLY — does NOT auto-analyze."""
    os.makedirs("uploads", exist_ok=True)
    dest = os.path.join("uploads", file.filename)
    with open(dest, "wb") as f:
        content = await file.read()
        f.write(content)

    ext = os.path.splitext(file.filename)[1].lower()
    file_info = {
        "status": "uploaded",
        "filename": file.filename,
        "size_bytes": len(content),
        "file_type": ext,
        "path": dest,
    }
    try:
        import pandas as pd
        if ext == ".csv":
            df = pd.read_csv(dest, nrows=5)
            file_info["preview_columns"] = list(df.columns)
            file_info["preview_rows"] = len(df)
        elif ext in (".xlsx", ".xls"):
            df = pd.read_excel(dest, nrows=5)
            file_info["preview_columns"] = list(df.columns)
            file_info["preview_rows"] = len(df)
        elif ext == ".json":
            with open(dest) as jf:
                data = json.load(jf)
            if isinstance(data, list) and data:
                file_info["preview_columns"] = list(data[0].keys()) if isinstance(data[0], dict) else []
                file_info["preview_rows"] = len(data)
    except Exception:
        pass
    return file_info


# ═══════════════════════════════════════════════════════════════════
# CHAT ENDPOINT (with session memory)
# ═══════════════════════════════════════════════════════════════════

@app.post("/api/chat")
def chat(req: ChatRequest):
    """Main chat endpoint - starts the multi-agent pipeline with memory context."""
    task_id = str(uuid.uuid4())

    session_id = req.session_id
    if not session_id:
        session = SessionManager.create_session(req.message[:60])
        session_id = session["id"]

    SessionManager.add_message(session_id, "user", req.message)

    task_progress[task_id] = {
        "status": "running",
        "steps": [],
        "result": None,
        "started_at": datetime.now().isoformat(),
        "session_id": session_id,
    }

    def _run():
        try:
            memory_context = get_context_for_planning(session_id)

            def _on_step(step):
                step["timestamp"] = datetime.now().isoformat()
                task_progress[task_id]["steps"].append(step)
                # ── Cost tracking: intercept agent_cost events from orchestrator ──
                if step.get("type") == "agent_cost":
                    _agent_category = "Core"
                    try:
                        from tools.ai_test_tools import AGENT_CONFIGS
                        _agent_category = AGENT_CONFIGS.get(
                            step["agent"], {}
                        ).get("category", "Core")
                    except Exception:
                        pass
                    cost_event = _get_cost_tracker().record_agent_cost(
                        agent=step["agent"],
                        model=step.get("model", "gpt-4.1-mini"),
                        time_ms=step.get("time_ms", 0),
                        workflow_id=task_id,
                        category=_agent_category,
                        tool_calls=step.get("tool_calls", 0),
                        success=step.get("success", True),
                    )
                    # Also update the legacy _agent_metrics store
                    _record_agent_metric(
                        step["agent"],
                        step.get("success", True),
                        step.get("time_ms", 0),
                        cost_usd=cost_event.get("total_cost_usd", 0),
                    )

            def _cancel_check():
                return task_id in cancelled_tasks

            def _approval_check(agent_name: str, instruction: str) -> bool:
                """Block until user approves or rejects. Returns True=approved, False=rejected."""
                event = threading.Event()
                pending_approvals[task_id] = {
                    "event": event,
                    "agent": agent_name,
                    "instruction": instruction,
                    "approved": None,
                    "requested_at": datetime.now().isoformat(),
                }
                task_progress[task_id]["awaiting_approval"] = True
                # Block here until the user responds (or task is cancelled)
                while not event.is_set():
                    if task_id in cancelled_tasks:
                        pending_approvals.pop(task_id, None)
                        task_progress[task_id].pop("awaiting_approval", None)
                        raise CancelledError("Pipeline cancelled while awaiting approval")
                    event.wait(timeout=1.0)  # Check every second for cancellation

                approved = pending_approvals[task_id].get("approved", False)
                pending_approvals.pop(task_id, None)
                task_progress[task_id].pop("awaiting_approval", None)
                return approved

            result = run_pipeline(
                req.message,
                model=req.model,
                on_step=_on_step,
                memory_context=memory_context,
                task_id=task_id,
                cancel_check=_cancel_check,
                approval_check=_approval_check,
            )
            task_progress[task_id]["status"] = "done"
            task_progress[task_id]["result"] = result

            final_resp = result.get("final_response", "")
            plan = result.get("plan", [])
            agents_used = [t["agent"] for t in plan if t["agent"] != "direct_response"]
            SessionManager.add_message(
                session_id, "assistant", final_resp,
                task_id=task_id, plan=plan,
                metadata={"agents_used": agents_used},
            )
        except CancelledError:
            task_progress[task_id]["status"] = "cancelled"
            task_progress[task_id]["result"] = {"final_response": "Task was cancelled by the user."}
            cancelled_tasks.discard(task_id)
        except Exception as e:
            task_progress[task_id]["status"] = "error"
            task_progress[task_id]["result"] = {"error": str(e)}

    thread = threading.Thread(target=_run, daemon=True)
    thread.start()
    return {"task_id": task_id, "session_id": session_id}


@app.get("/api/chat/status/{task_id}")
def chat_status(task_id: str):
    """Poll chat task status with live step updates."""
    progress = task_progress.get(task_id)
    if not progress:
        return {"error": "Task not found"}
    return progress


@app.post("/api/chat/cancel/{task_id}")
def cancel_task(task_id: str):
    """Cancel a running task. The pipeline will stop after the current agent finishes."""
    progress = task_progress.get(task_id)
    if not progress:
        return {"error": "Task not found"}
    if progress["status"] != "running":
        return {"error": "Task is not running", "status": progress["status"]}
    cancelled_tasks.add(task_id)
    return {"status": "cancelling", "task_id": task_id}


@app.post("/api/chat/approve/{task_id}")
def approve_task(task_id: str, req: ApprovalRequest):
    """Approve or reject a pending approval gate for a running task."""
    approval = pending_approvals.get(task_id)
    if not approval:
        return {"error": "No pending approval for this task"}
    approval["approved"] = req.approved
    approval["event"].set()  # Unblock the waiting thread
    return {
        "status": "approved" if req.approved else "rejected",
        "task_id": task_id,
        "agent": approval.get("agent"),
    }


@app.get("/api/chat/approval/{task_id}")
def get_approval_status(task_id: str):
    """Check if a task has a pending approval request."""
    approval = pending_approvals.get(task_id)
    if not approval:
        return {"pending": False, "task_id": task_id}
    return {
        "pending": True,
        "task_id": task_id,
        "agent": approval.get("agent"),
        "instruction": approval.get("instruction"),
        "requested_at": approval.get("requested_at"),
    }


# ═══════════════════════════════════════════════════════════════════
# CHAT HISTORY / SESSIONS
# ═══════════════════════════════════════════════════════════════════

@app.get("/api/history")
def list_sessions(limit: int = 50):
    """List all chat sessions (newest first)."""
    return {"sessions": SessionManager.list_sessions(limit)}


@app.get("/api/history/{session_id}")
def get_session(session_id: str):
    """Get a specific chat session with all messages."""
    session = SessionManager.get_session(session_id)
    if not session:
        return {"error": "Session not found"}
    return session


@app.delete("/api/history/{session_id}")
def delete_session(session_id: str):
    """Delete a chat session."""
    return {"deleted": SessionManager.delete_session(session_id), "session_id": session_id}


# ═══════════════════════════════════════════════════════════════════
# FEEDBACK / REINFORCEMENT
# ═══════════════════════════════════════════════════════════════════

@app.post("/api/feedback/{task_id}")
def submit_feedback(task_id: str, req: FeedbackRequest):
    """Submit user feedback for a completed task."""
    FeedbackManager.record_feedback(
        task_id=task_id, rating=req.rating, comment=req.comment,
        session_id=req.session_id, agents_used=req.agents_used,
        user_query=req.user_query,
    )
    return {"status": "recorded", "task_id": task_id, "rating": req.rating}


@app.get("/api/feedback")
def get_all_feedback(limit: int = 50):
    """Get all feedback entries."""
    return {"feedback": FeedbackManager.get_all_feedback(limit)}


@app.get("/api/feedback/performance")
def get_agent_performance():
    """Get agent performance stats from feedback."""
    return {"performance": FeedbackManager.get_agent_performance()}


# ═══════════════════════════════════════════════════════════════════
# UNDO
# ═══════════════════════════════════════════════════════════════════

@app.post("/api/undo/{task_id}")
def undo_task(task_id: str):
    """Undo the actions performed by a task."""
    return UndoManager.mark_undone(task_id)


@app.get("/api/undo/{task_id}")
def get_undo_info(task_id: str):
    """Get undo information for a task."""
    actions = UndoManager.get_actions(task_id)
    return {
        "task_id": task_id,
        "actions": actions,
        "can_undo": any(a.get("reversible") and not a.get("undone") for a in actions),
    }


# ═══════════════════════════════════════════════════════════════════
# DATABASE TABLES (proxy to Express server)
# ═══════════════════════════════════════════════════════════════════

@app.get("/api/db/tables")
def list_db_tables():
    """List all available database tables from the D4 system."""
    import requests as req_lib
    express_url = os.getenv("EXPRESS_API_URL", "http://localhost:5000")
    system_token = os.getenv("SYSTEM_TOKEN", "system-api-token-12345-for-internal-tools")
    try:
        resp = req_lib.get(
            f"{express_url}/api/d4-data/tables",
            headers={"x-system-token": system_token}, timeout=10,
        )
        if resp.ok:
            return resp.json()
        return {"error": f"Express API returned {resp.status_code}", "tables": []}
    except req_lib.exceptions.ConnectionError:
        return {"error": "Cannot connect to Express server on port 5000", "tables": []}
    except Exception as e:
        return {"error": str(e), "tables": []}


@app.get("/api/db/tables/{name}")
def load_db_table(name: str, limit: int = 1000, load_as_dataset: bool = True):
    """Fetch data from a database table. Optionally loads into data store."""
    import requests as req_lib
    import pandas as pd
    express_url = os.getenv("EXPRESS_API_URL", "http://localhost:5000")
    system_token = os.getenv("SYSTEM_TOKEN", "system-api-token-12345-for-internal-tools")
    try:
        resp = req_lib.get(
            f"{express_url}/api/d4-data/tables/{name}",
            headers={"x-system-token": system_token},
            params={"limit": limit}, timeout=30,
        )
        if not resp.ok:
            return {"error": f"Failed to fetch table '{name}': {resp.status_code}"}
        data = resp.json()
        rows = data.get("data", [])
        if load_as_dataset and rows:
            df = pd.DataFrame(rows)
            dataset_name = f"db_{name}"
            data_store.store_dataset(dataset_name, df, source=f"database:{name}")
            data["loaded_as"] = dataset_name
            data["message"] = f"Loaded {len(rows)} rows from '{name}' as dataset '{dataset_name}'"
        return data
    except req_lib.exceptions.ConnectionError:
        return {"error": "Cannot connect to Express server"}
    except Exception as e:
        return {"error": str(e)}


# ═══════════════════════════════════════════════════════════════════
# RESET & UTILITIES
# ═══════════════════════════════════════════════════════════════════

@app.post("/api/reset")
def reset_data():
    """Reset all loaded datasets and regenerate samples."""
    data_store.clear_all()
    data_store.clear_chat_history()
    generate_all_samples()
    return {"status": "reset", "message": "All data cleared and samples regenerated."}


@app.get("/api/sample_files")
def list_sample_files():
    """List available sample data files."""
    files = []
    for directory in ["sample_data", "uploads"]:
        if os.path.exists(directory):
            for f in os.listdir(directory):
                fpath = os.path.join(directory, f)
                if os.path.isfile(fpath):
                    files.append({
                        "filename": f,
                        "location": directory,
                        "size_kb": round(os.path.getsize(fpath) / 1024, 1),
                    })
    return {"files": files}


# ═══════════════════════════════════════════════════════════════════
# AI TRACKER ENDPOINTS
# ═══════════════════════════════════════════════════════════════════

# In-memory metrics store (persists as long as server is running)
_agent_metrics: dict = {}   # agent_name -> { invocations, successes, failures, total_time_ms, cost_usd }
_workflow_log: list = []     # recent workflow executions


def _init_metrics():
    """Initialize metrics for all agents."""
    from tools.ai_test_tools import AGENT_CONFIGS
    for name in AGENT_CONFIGS:
        if name not in _agent_metrics:
            _agent_metrics[name] = {
                "invocations": 0, "successes": 0, "failures": 0,
                "total_time_ms": 0, "total_cost_usd": 0.0,
                "last_used": None, "avg_time_ms": 0,
            }
    # Also add planning, direct_response, ai_test, ai_fix
    for extra in ["planning", "direct_response", "ai_test", "ai_fix"]:
        if extra not in _agent_metrics:
            _agent_metrics[extra] = {
                "invocations": 0, "successes": 0, "failures": 0,
                "total_time_ms": 0, "total_cost_usd": 0.0,
                "last_used": None, "avg_time_ms": 0,
            }


def _record_agent_metric(agent_name: str, success: bool, time_ms: float, cost_usd: float = 0.0):
    """Record a metric for an agent invocation."""
    _init_metrics()
    m = _agent_metrics.setdefault(agent_name, {
        "invocations": 0, "successes": 0, "failures": 0,
        "total_time_ms": 0, "total_cost_usd": 0.0, "last_used": None, "avg_time_ms": 0,
    })
    m["invocations"] += 1
    if success:
        m["successes"] += 1
    else:
        m["failures"] += 1
    m["total_time_ms"] += time_ms
    m["total_cost_usd"] += cost_usd
    m["last_used"] = datetime.now().isoformat()
    m["avg_time_ms"] = round(m["total_time_ms"] / m["invocations"], 1) if m["invocations"] > 0 else 0


@app.get("/api/tracker/agents")
def tracker_agents():
    """Get all agents with their status, configuration, and metrics."""
    from tools.ai_test_tools import test_all_agents, AGENT_CONFIGS
    _init_metrics()

    test_results = test_all_agents()
    agents_list = []

    for name, result in test_results["agents"].items():
        metrics = _agent_metrics.get(name, {})
        agents_list.append({
            "name": name,
            "label": result.get("category", "Unknown") + " - " + name,
            "category": result.get("category", "Unknown"),
            "status": result["status"],
            "env_vars": result.get("env_vars", {}),
            "deps": result.get("deps", {}),
            "module_import": result.get("module_import", "unknown"),
            "issues": result.get("issues", []),
            "metrics": {
                "invocations": metrics.get("invocations", 0),
                "successes": metrics.get("successes", 0),
                "failures": metrics.get("failures", 0),
                "avg_time_ms": metrics.get("avg_time_ms", 0),
                "total_cost_usd": round(metrics.get("total_cost_usd", 0), 4),
                "last_used": metrics.get("last_used"),
            },
        })

    # Add special agents
    for extra in ["ai_test", "ai_fix"]:
        metrics = _agent_metrics.get(extra, {})
        agents_list.append({
            "name": extra,
            "label": "AI Test" if extra == "ai_test" else "AI Fix",
            "category": "AI Operations",
            "status": "ready",
            "env_vars": {"OPENAI_API_KEY": bool(os.getenv("OPENAI_API_KEY", ""))},
            "deps": {},
            "module_import": "ok",
            "issues": [],
            "metrics": {
                "invocations": metrics.get("invocations", 0),
                "successes": metrics.get("successes", 0),
                "failures": metrics.get("failures", 0),
                "avg_time_ms": metrics.get("avg_time_ms", 0),
                "total_cost_usd": round(metrics.get("total_cost_usd", 0), 4),
                "last_used": metrics.get("last_used"),
            },
        })

    return {
        "agents": agents_list,
        "summary": test_results["summary"],
        "total": len(agents_list),
    }


@app.get("/api/tracker/metrics")
def tracker_metrics():
    """Get aggregated metrics across all agents."""
    _init_metrics()
    total_invocations = sum(m.get("invocations", 0) for m in _agent_metrics.values())
    total_successes = sum(m.get("successes", 0) for m in _agent_metrics.values())
    total_failures = sum(m.get("failures", 0) for m in _agent_metrics.values())
    total_cost = sum(m.get("total_cost_usd", 0) for m in _agent_metrics.values())
    avg_time = (
        sum(m.get("total_time_ms", 0) for m in _agent_metrics.values()) / total_invocations
        if total_invocations > 0 else 0
    )

    # Top agents by usage
    top_agents = sorted(
        [{"name": k, **v} for k, v in _agent_metrics.items()],
        key=lambda x: x.get("invocations", 0),
        reverse=True,
    )[:10]

    return {
        "total_invocations": total_invocations,
        "total_successes": total_successes,
        "total_failures": total_failures,
        "success_rate": round(total_successes / total_invocations * 100, 1) if total_invocations > 0 else 0,
        "total_cost_usd": round(total_cost, 4),
        "avg_time_ms": round(avg_time, 1),
        "top_agents": top_agents,
        "agent_metrics": _agent_metrics,
    }


@app.get("/api/tracker/costs")
def tracker_costs():
    """Get comprehensive cost breakdown data for the Cost tab."""
    return _get_cost_tracker().get_full_summary()


@app.get("/api/tracker/credentials")
def tracker_credentials():
    """Get the credential configuration status for all agents."""
    from tools.ai_test_tools import AGENT_CONFIGS

    creds = {}
    for name, config in AGENT_CONFIGS.items():
        agent_creds = {}
        for var in config["env_vars"]:
            val = os.getenv(var, "")
            agent_creds[var] = {
                "is_set": bool(val),
                "masked": val[:4] + "****" if val and len(val) > 4 else ("****" if val else ""),
            }
        creds[name] = {
            "category": config["category"],
            "credentials": agent_creds,
            "all_configured": all(os.getenv(v, "") for v in config["env_vars"]),
        }

    return {"credentials": creds}


class CredentialUpdate(BaseModel):
    env_vars: dict  # { "VAR_NAME": "value", ... }


@app.post("/api/tracker/credentials/{agent_name}")
def update_agent_credentials(agent_name: str, req: CredentialUpdate):
    """Update environment variables for an agent. Writes to .env file and reloads."""
    from tools.ai_test_tools import AGENT_CONFIGS

    config = AGENT_CONFIGS.get(agent_name)
    if not config:
        return {"error": f"Unknown agent: {agent_name}"}

    env_path = os.path.join(os.path.dirname(__file__), ".env")
    allowed_vars = set(config["env_vars"])
    updated = []

    for var_name, var_value in req.env_vars.items():
        if var_name not in allowed_vars:
            continue
        # Update in current process
        os.environ[var_name] = var_value
        updated.append(var_name)
        # Also write/update in .env file
        _update_env_file(env_path, var_name, var_value)

    # Reload dotenv
    load_dotenv(env_path, override=True)

    return {
        "status": "updated",
        "agent": agent_name,
        "updated_vars": updated,
        "message": f"Updated {len(updated)} environment variable(s) for {agent_name}",
    }


def _update_env_file(env_path: str, key: str, value: str):
    """Update or add an environment variable in the .env file."""
    lines = []
    found = False
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            lines = f.readlines()

    new_lines = []
    for line in lines:
        stripped = line.strip()
        # Match both commented and uncommented versions
        if stripped.startswith(f"# {key}=") or stripped.startswith(f"#{key}=") or stripped.startswith(f"{key}="):
            new_lines.append(f"{key}={value}\n")
            found = True
        else:
            new_lines.append(line)

    if not found:
        new_lines.append(f"\n{key}={value}\n")

    with open(env_path, "w", encoding="utf-8") as f:
        f.writelines(new_lines)


@app.post("/api/tracker/test/{agent_name}")
def test_single_agent(agent_name: str):
    """Run a configuration test for a specific agent."""
    from tools.ai_test_tools import test_agent
    result = test_agent(agent_name)
    _record_agent_metric("ai_test", result["status"] in ("ready", "not_configured"), 0)
    return result


@app.post("/api/tracker/test-all")
def test_all_agents_endpoint():
    """Run configuration tests for all agents."""
    from tools.ai_test_tools import test_all_agents
    result = test_all_agents()
    _record_agent_metric("ai_test", True, 0)
    return result


@app.post("/api/tracker/fix/diagnose")
def diagnose_endpoint():
    """Run AI Fix Agent diagnostics."""
    from tools.ai_fix_tools import diagnose_issues
    result = json.loads(diagnose_issues())
    _record_agent_metric("ai_fix", True, 0)
    return result


@app.post("/api/tracker/fix/auto-fix")
def auto_fix_endpoint():
    """Automatically fix missing dependencies."""
    from tools.ai_fix_tools import auto_fix_dependencies
    result = json.loads(auto_fix_dependencies())
    _record_agent_metric("ai_fix", True, 0)
    return result


@app.get("/api/tracker/fix/history")
def fix_history_endpoint():
    """Get fix history."""
    from tools.ai_fix_tools import get_fix_history
    return json.loads(get_fix_history())


@app.get("/api/tracker/workflows")
def tracker_workflows():
    """Get recent workflow executions from task progress."""
    workflows = []
    for task_id, progress in list(task_progress.items())[-50:]:
        agents_used = set()
        for step in progress.get("steps", []):
            if step.get("agent"):
                agents_used.add(step["agent"])
        workflows.append({
            "task_id": task_id,
            "status": progress.get("status", "unknown"),
            "started_at": progress.get("started_at"),
            "agents_used": list(agents_used),
            "step_count": len(progress.get("steps", [])),
            "session_id": progress.get("session_id"),
        })
    return {"workflows": list(reversed(workflows))}


# ─── Startup ────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    generate_all_samples()
    _init_metrics()
    print("=" * 60)
    print("  Multi-Agent Data Platform")
    print("  http://localhost:8501")
    print("=" * 60)
    print("  Agents (52): Planning, Ingestion, Analysis, Profiling,")
    print("    Visualization, Mapping, Reconciliation, Email, Calendar,")
    print("    Document/PDF, Forecasting, Web, Snowflake, Databricks,")
    print("    Tableau, Power BI, Reflection/QA, Reporting, Screen,")
    print("    Data Loader, Reinforcement, Transform,")
    print("    Slack, Teams, WhatsApp, Discord, Twilio SMS, Telegram,")
    print("    HubSpot, Salesforce, Pipedrive,")
    print("    AWS S3, Google Drive, Dropbox,")
    print("    Google Sheets, Notion, Confluence,")
    print("    MongoDB, BigQuery, MySQL, Pinecone,")
    print("    JIRA, Stripe, Razorpay, QuickBooks, Plaid, Xero,")
    print("    Azure IoT Hub, OPC-UA, MCP, AI Test, AI Fix")
    print("  Features: Memory, History, Undo, Feedback, Approval, Tracker")
    print("=" * 60)
    uvicorn.run(app, host="0.0.0.0", port=8501)
