"""
Orchestrator - Executes the plan created by the Planning Agent.
Routes tasks to specialist agents, manages dependencies, compiles results.
Integrates memory context, undo tracking, feedback logging, and approval gates.
"""

import json
import time
from typing import Callable, Optional
from agents.planning_agent import create_plan
from agents import ingestion_agent, analysis_agent, profiling_agent
from agents import visualization_agent, mapping_agent, reconciliation_agent
from agents import email_agent, calendar_agent, document_agent, forecasting_agent, web_agent
from agents import snowflake_agent, databricks_agent, tableau_agent, powerbi_agent
from agents import reflection_agent, reporting_agent, screen_agent
from agents import data_loader_agent, reinforcement_agent, transform_agent
# Communication agents
from agents import slack_agent, teams_agent, whatsapp_agent
from agents import discord_agent, twilio_sms_agent, telegram_agent
# CRM agents
from agents import hubspot_agent, salesforce_agent, pipedrive_agent
# Cloud storage agents
from agents import aws_s3_agent, google_drive_agent, dropbox_agent
# Productivity agents
from agents import google_sheets_agent, notion_agent, confluence_agent
# Database agents
from agents import mongodb_agent, bigquery_agent, mysql_db_agent, pinecone_agent
# Project management & finance
from agents import jira_agent, stripe_agent
# Payment / Accounting
from agents import razorpay_agent, quickbooks_agent, plaid_agent, xero_agent
# IoT / Industrial
from agents import azure_iot_agent, opcua_agent
# MCP
from agents import mcp_agent
# AI Test & Fix
from agents import ai_test_agent, ai_fix_agent
from memory import UndoManager


class CancelledError(Exception):
    """Raised when a pipeline is cancelled by the user."""
    pass


class RejectedError(Exception):
    """Raised when a user rejects an approval request."""
    pass


# Agents that require user approval before execution
CRITICAL_AGENTS = {"email", "calendar", "screen", "data_loader",
                   "slack", "teams", "whatsapp", "discord", "twilio_sms", "telegram",
                   "stripe", "razorpay", "quickbooks", "plaid", "xero"}

# Map agent names to their run functions
AGENT_REGISTRY = {
    "ingestion": ingestion_agent.run,
    "analysis": analysis_agent.run,
    "profiling": profiling_agent.run,
    "visualization": visualization_agent.run,
    "mapping": mapping_agent.run,
    "reconciliation": reconciliation_agent.run,
    "email": email_agent.run,
    "calendar": calendar_agent.run,
    "document": document_agent.run,
    "forecasting": forecasting_agent.run,
    "web": web_agent.run,
    "snowflake": snowflake_agent.run,
    "databricks": databricks_agent.run,
    "tableau": tableau_agent.run,
    "powerbi": powerbi_agent.run,
    "reflection": reflection_agent.run,
    "reporting": reporting_agent.run,
    "screen": screen_agent.run,
    "data_loader": data_loader_agent.run,
    "reinforcement": reinforcement_agent.run,
    "transform": transform_agent.run,
    # Communication
    "slack": slack_agent.run,
    "teams": teams_agent.run,
    "whatsapp": whatsapp_agent.run,
    "discord": discord_agent.run,
    "twilio_sms": twilio_sms_agent.run,
    "telegram": telegram_agent.run,
    # CRM
    "hubspot": hubspot_agent.run,
    "salesforce": salesforce_agent.run,
    "pipedrive": pipedrive_agent.run,
    # Cloud storage
    "aws_s3": aws_s3_agent.run,
    "google_drive": google_drive_agent.run,
    "dropbox": dropbox_agent.run,
    # Productivity
    "google_sheets": google_sheets_agent.run,
    "notion": notion_agent.run,
    "confluence": confluence_agent.run,
    # Databases
    "mongodb": mongodb_agent.run,
    "bigquery": bigquery_agent.run,
    "mysql_db": mysql_db_agent.run,
    "pinecone": pinecone_agent.run,
    # Project management & finance
    "jira": jira_agent.run,
    "stripe": stripe_agent.run,
    # Payment / Accounting
    "razorpay": razorpay_agent.run,
    "quickbooks": quickbooks_agent.run,
    "plaid": plaid_agent.run,
    "xero": xero_agent.run,
    # IoT / Industrial
    "azure_iot": azure_iot_agent.run,
    "opcua": opcua_agent.run,
    # MCP
    "mcp": mcp_agent.run,
    # AI Test & Fix
    "ai_test": ai_test_agent.run,
    "ai_fix": ai_fix_agent.run,
}

AGENT_LABELS = {
    "ingestion": "Data Ingestion",
    "analysis": "Data Analysis",
    "profiling": "Data Profiling",
    "visualization": "Data Visualization",
    "mapping": "Data Mapping",
    "reconciliation": "Data Reconciliation",
    "email": "Email",
    "calendar": "Calendar",
    "document": "Document/PDF",
    "forecasting": "Forecasting",
    "web": "Web Scraper",
    "snowflake": "Snowflake",
    "databricks": "Databricks",
    "tableau": "Tableau",
    "powerbi": "Power BI",
    "reflection": "Reflection/QA",
    "reporting": "Reporting",
    "screen": "Screen Control",
    "data_loader": "Data Loader",
    "reinforcement": "Reinforcement",
    "transform": "Transform",
    "planning": "Planning",
    "direct_response": "Assistant",
    # Communication
    "slack": "Slack",
    "teams": "Microsoft Teams",
    "whatsapp": "WhatsApp",
    "discord": "Discord",
    "twilio_sms": "Twilio SMS",
    "telegram": "Telegram",
    # CRM
    "hubspot": "HubSpot",
    "salesforce": "Salesforce",
    "pipedrive": "Pipedrive",
    # Cloud storage
    "aws_s3": "AWS S3",
    "google_drive": "Google Drive",
    "dropbox": "Dropbox",
    # Productivity
    "google_sheets": "Google Sheets",
    "notion": "Notion",
    "confluence": "Confluence",
    # Databases
    "mongodb": "MongoDB",
    "bigquery": "BigQuery",
    "mysql_db": "MySQL",
    "pinecone": "Pinecone",
    # Project management & finance
    "jira": "JIRA",
    "stripe": "Stripe",
    # Payment / Accounting
    "razorpay": "Razorpay",
    "quickbooks": "QuickBooks",
    "plaid": "Plaid",
    "xero": "Xero",
    # IoT / Industrial
    "azure_iot": "Azure IoT Hub",
    "opcua": "OPC-UA",
    # MCP
    "mcp": "MCP",
    # AI Test & Fix
    "ai_test": "AI Test",
    "ai_fix": "AI Fix",
}


def run_pipeline(user_message: str, model: str = "gpt-4.1-mini",
                  on_step: Optional[Callable] = None,
                  memory_context: str = "",
                  task_id: str = "",
                  cancel_check: Optional[Callable] = None,
                  approval_check: Optional[Callable] = None) -> dict:
    """
    Full pipeline: plan -> execute agents -> compile results.
    
    Args:
        user_message: The user's request
        model: LLM model to use
        on_step: Callback function for live step updates
        memory_context: Conversation history + learned preferences for planning
        task_id: Task ID for undo tracking
        cancel_check: Callable that returns True when the task should be cancelled
        approval_check: Callable(agent_name, instruction) → bool; blocks until user approves/rejects.
                        Returns True if approved, False if rejected.
        
    Returns:
        dict with "plan", "results", "final_response"
    """
    # Step 1: Create plan (with memory context)
    if on_step:
        on_step({"agent": "planning", "type": "start", "detail": "Analyzing your request and creating an execution plan..."})

    plan = create_plan(user_message, model, memory_context=memory_context)

    if on_step:
        plan_summary = "\n".join([f"  {i+1}. [{t['agent'].upper()}] {t['instruction']}" for i, t in enumerate(plan)])
        on_step({"agent": "planning", "type": "done", "detail": f"Plan created with {len(plan)} step(s):\n{plan_summary}"})

    # Handle direct responses (simple chat)
    if len(plan) == 1 and plan[0]["agent"] == "direct_response":
        return {
            "plan": plan,
            "results": [{"agent": "direct_response", "result": plan[0]["instruction"]}],
            "final_response": plan[0]["instruction"],
        }

    # Step 2: Execute plan
    results = []
    for i, task in enumerate(plan):
        agent_name = task["agent"]
        instruction = task["instruction"]
        depends = task.get("depends_on", [])

        # ── Check for cancellation before each step ──
        if cancel_check and cancel_check():
            if on_step:
                on_step({"agent": "system", "type": "cancelled", "detail": "Pipeline cancelled by user."})
            raise CancelledError("Pipeline cancelled by user")

        if agent_name == "direct_response":
            results.append({"agent": "direct_response", "result": instruction})
            continue

        agent_fn = AGENT_REGISTRY.get(agent_name)
        if not agent_fn:
            err = f"Unknown agent: {agent_name}"
            results.append({"agent": agent_name, "result": err})
            if on_step:
                on_step({"agent": agent_name, "type": "error", "detail": err})
            continue

        # Build context from dependent steps
        context_parts = []
        for dep_idx in depends:
            if 0 <= dep_idx < len(results):
                dep = results[dep_idx]
                context_parts.append(f"[{AGENT_LABELS.get(dep['agent'], dep['agent'])} result]: {dep['result'][:2000]}")
        context = "\n\n".join(context_parts)

        # ── Approval gate for critical agents ──
        if agent_name in CRITICAL_AGENTS and approval_check:
            if on_step:
                on_step({
                    "agent": agent_name,
                    "type": "approval_needed",
                    "detail": f"⚠️ **Approval required** before running {AGENT_LABELS.get(agent_name, agent_name)} agent.\n\nAction: {instruction}",
                    "instruction": instruction,
                })
            try:
                approved = approval_check(agent_name, instruction)
                if not approved:
                    skip_msg = f"⛔ Skipped: User rejected the {AGENT_LABELS.get(agent_name, agent_name)} step."
                    results.append({"agent": agent_name, "result": skip_msg})
                    if on_step:
                        on_step({"agent": agent_name, "type": "rejected", "detail": skip_msg})
                    continue
                else:
                    if on_step:
                        on_step({"agent": agent_name, "type": "approved", "detail": f"✅ Approved. Running {AGENT_LABELS.get(agent_name, agent_name)}..."})
            except CancelledError:
                raise
            except Exception as e:
                # If approval check fails, skip the step
                skip_msg = f"Approval error: {str(e)}. Skipping {AGENT_LABELS.get(agent_name, agent_name)} step."
                results.append({"agent": agent_name, "result": skip_msg})
                if on_step:
                    on_step({"agent": agent_name, "type": "error", "detail": skip_msg})
                continue

        # Execute agent
        _agent_start = time.time()
        _agent_success = True
        _tool_call_count = 0
        try:
            # Count tool calls via on_step wrapper
            _orig_on_step = on_step
            def _counting_on_step(step):
                nonlocal _tool_call_count
                if step.get("type") == "tool_call":
                    _tool_call_count += 1
                if _orig_on_step:
                    _orig_on_step(step)

            result = agent_fn(instruction, model=model, on_step=_counting_on_step, context=context)
        except TypeError:
            # Some agents might not accept context parameter
            try:
                result = agent_fn(instruction, model=model, on_step=_counting_on_step)
            except Exception as e:
                result = f"Agent error: {str(e)}"
                _agent_success = False
        except Exception as e:
            result = f"Agent error: {str(e)}"
            _agent_success = False
            if on_step:
                on_step({"agent": agent_name, "type": "error", "detail": result})

        _agent_elapsed_ms = (time.time() - _agent_start) * 1000

        # Emit cost event for tracking
        if on_step:
            on_step({
                "agent": agent_name,
                "type": "agent_cost",
                "time_ms": round(_agent_elapsed_ms, 1),
                "model": model,
                "tool_calls": _tool_call_count,
                "success": _agent_success,
            })

        results.append({"agent": agent_name, "result": result})

        # Log action for undo tracking
        if task_id and result and not result.startswith("Agent error"):
            reversible = agent_name in ("ingestion", "data_loader", "screen")
            undo_info = {}
            if agent_name == "ingestion":
                # Try to extract dataset name from result
                try:
                    r = json.loads(result) if isinstance(result, str) and result.startswith("{") else {}
                    if r.get("dataset_name"):
                        undo_info["dataset_name"] = r["dataset_name"]
                except Exception:
                    pass
            elif agent_name == "data_loader":
                undo_info["instruction"] = instruction[:200]
            elif agent_name == "screen":
                undo_info["previous_route"] = "/dashboard"
            elif agent_name == "email":
                reversible = False

            UndoManager.log_action(
                task_id=task_id,
                action_type=f"agent_{agent_name}",
                details={"instruction": instruction[:200], "agent": agent_name},
                reversible=reversible,
                undo_info=undo_info,
            )

    # Step 3: Compile final response
    final_response = _compile_response(plan, results)

    return {
        "plan": plan,
        "results": results,
        "final_response": final_response,
    }


def _compile_response(plan: list, results: list) -> str:
    """Compile results from all agents into a final response."""
    if len(results) == 1:
        return results[0]["result"]

    parts = []
    for i, (task, result) in enumerate(zip(plan, results)):
        agent = task["agent"]
        label = AGENT_LABELS.get(agent, agent)
        if agent != "direct_response":
            parts.append(f"### {label}\n{result['result']}")

    return "\n\n---\n\n".join(parts)
