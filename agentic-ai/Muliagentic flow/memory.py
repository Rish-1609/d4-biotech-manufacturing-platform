"""
Memory System for D4 Multi-Agent Platform
Provides short-term (session) and long-term (persistent) memory,
chat history management, action logging for undo, and feedback storage.
"""

import os
import json
import threading
import time
import uuid
from datetime import datetime
from typing import Dict, List, Optional, Any

_lock = threading.Lock()

# ─── Directories ────────────────────────────────────────────────────
MEMORY_DIR = os.path.join(os.path.dirname(__file__), "memory_store")
SESSIONS_DIR = os.path.join(MEMORY_DIR, "sessions")
FEEDBACK_DIR = os.path.join(MEMORY_DIR, "feedback")
UNDO_DIR = os.path.join(MEMORY_DIR, "undo")
LEARNING_FILE = os.path.join(MEMORY_DIR, "learned_preferences.json")

for _d in [MEMORY_DIR, SESSIONS_DIR, FEEDBACK_DIR, UNDO_DIR]:
    os.makedirs(_d, exist_ok=True)


# ═══════════════════════════════════════════════════════════════════
# SESSION / CHAT HISTORY MANAGEMENT
# ═══════════════════════════════════════════════════════════════════

class SessionManager:
    """Manages persistent chat sessions with short-term and long-term memory."""

    @staticmethod
    def create_session(title: str = "New Chat") -> dict:
        """Create a new chat session."""
        session_id = str(uuid.uuid4())[:8]
        session = {
            "id": session_id,
            "title": title,
            "messages": [],
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat(),
        }
        _save_session(session)
        return session

    @staticmethod
    def get_session(session_id: str) -> Optional[dict]:
        """Load a session by ID."""
        return _load_session(session_id)

    @staticmethod
    def list_sessions(limit: int = 50) -> List[dict]:
        """List all sessions, newest first. Returns summary (no messages)."""
        sessions = []
        with _lock:
            if not os.path.exists(SESSIONS_DIR):
                return []
            for fname in os.listdir(SESSIONS_DIR):
                if fname.endswith(".json"):
                    try:
                        with open(os.path.join(SESSIONS_DIR, fname), "r") as f:
                            s = json.load(f)
                        sessions.append({
                            "id": s["id"],
                            "title": s.get("title", "Untitled"),
                            "message_count": len(s.get("messages", [])),
                            "created_at": s.get("created_at"),
                            "updated_at": s.get("updated_at"),
                            "preview": s["messages"][-1]["content"][:100] if s.get("messages") else "",
                        })
                    except Exception:
                        continue
        sessions.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
        return sessions[:limit]

    @staticmethod
    def add_message(session_id: str, role: str, content: str,
                    task_id: Optional[str] = None,
                    agent: Optional[str] = None,
                    plan: Optional[list] = None,
                    metadata: Optional[dict] = None) -> dict:
        """Add a message to a session."""
        session = _load_session(session_id)
        if not session:
            session = SessionManager.create_session()
            session_id = session["id"]

        msg = {
            "id": str(uuid.uuid4())[:8],
            "role": role,
            "content": content,
            "timestamp": datetime.now().isoformat(),
        }
        if task_id:
            msg["task_id"] = task_id
        if agent:
            msg["agent"] = agent
        if plan:
            msg["plan"] = plan
        if metadata:
            msg["metadata"] = metadata

        session["messages"].append(msg)
        session["updated_at"] = datetime.now().isoformat()

        # Auto-title from first user message
        if len(session["messages"]) <= 2 and role == "user":
            session["title"] = content[:60] + ("..." if len(content) > 60 else "")

        _save_session(session)
        return msg

    @staticmethod
    def delete_session(session_id: str) -> bool:
        """Delete a session by ID."""
        path = os.path.join(SESSIONS_DIR, f"{session_id}.json")
        with _lock:
            if os.path.exists(path):
                os.remove(path)
                return True
        return False

    @staticmethod
    def get_recent_context(session_id: str, max_messages: int = 10) -> List[dict]:
        """
        Get recent conversation context (SHORT-TERM MEMORY).
        Returns the last N messages formatted for the LLM.
        """
        session = _load_session(session_id)
        if not session or not session.get("messages"):
            return []
        recent = session["messages"][-max_messages:]
        return [{"role": m["role"], "content": m["content"]} for m in recent]

    @staticmethod
    def get_session_summary(session_id: str) -> str:
        """
        Get a condensed summary of the session (LONG-TERM MEMORY context).
        Returns key facts from the conversation.
        """
        session = _load_session(session_id)
        if not session or not session.get("messages"):
            return ""
        # Collect key facts: datasets mentioned, actions taken, user preferences
        facts = []
        for m in session["messages"]:
            if m["role"] == "user":
                facts.append(f"User asked: {m['content'][:150]}")
            elif m["role"] == "assistant" and m.get("plan"):
                agents = [t["agent"] for t in m["plan"] if t["agent"] != "direct_response"]
                if agents:
                    facts.append(f"Used agents: {', '.join(agents)}")
        # Keep summary concise
        return "\n".join(facts[-20:])


# ═══════════════════════════════════════════════════════════════════
# UNDO / ACTION LOG
# ═══════════════════════════════════════════════════════════════════

class UndoManager:
    """Tracks reversible actions for undo capability."""

    @staticmethod
    def log_action(task_id: str, action_type: str, details: dict,
                   reversible: bool = True, undo_info: Optional[dict] = None):
        """
        Log an action that may be undoable.
        action_type: 'data_load', 'data_write', 'screen_navigate', 'email_send', 'file_upload', etc.
        """
        entry = {
            "task_id": task_id,
            "action_type": action_type,
            "details": details,
            "reversible": reversible,
            "undo_info": undo_info or {},
            "timestamp": datetime.now().isoformat(),
            "undone": False,
        }
        path = os.path.join(UNDO_DIR, f"{task_id}.json")
        # Append to existing log or create new
        with _lock:
            existing = []
            if os.path.exists(path):
                try:
                    with open(path, "r") as f:
                        existing = json.load(f)
                except Exception:
                    existing = []
            if not isinstance(existing, list):
                existing = [existing]
            existing.append(entry)
            with open(path, "w") as f:
                json.dump(existing, f, indent=2)

    @staticmethod
    def get_actions(task_id: str) -> List[dict]:
        """Get all logged actions for a task."""
        path = os.path.join(UNDO_DIR, f"{task_id}.json")
        with _lock:
            if os.path.exists(path):
                try:
                    with open(path, "r") as f:
                        data = json.load(f)
                    return data if isinstance(data, list) else [data]
                except Exception:
                    return []
        return []

    @staticmethod
    def mark_undone(task_id: str) -> dict:
        """
        Mark a task's actions as undone and return undo instructions.
        Returns: {"undone": True, "actions": [...reversed actions...]}
        """
        import data_store
        actions = UndoManager.get_actions(task_id)
        if not actions:
            return {"undone": False, "error": "No actions found for this task"}

        undo_results = []
        for action in reversed(actions):
            if action.get("undone"):
                continue
            if not action.get("reversible"):
                undo_results.append({
                    "action": action["action_type"],
                    "status": "not_reversible",
                    "detail": f"Cannot undo {action['action_type']}"
                })
                continue

            # Execute undo based on action type
            try:
                if action["action_type"] == "data_load":
                    dataset_name = action["undo_info"].get("dataset_name")
                    if dataset_name:
                        data_store.remove_dataset(dataset_name)
                        undo_results.append({
                            "action": "data_load",
                            "status": "undone",
                            "detail": f"Removed dataset '{dataset_name}'"
                        })
                elif action["action_type"] == "data_write":
                    undo_results.append({
                        "action": "data_write",
                        "status": "undone",
                        "detail": f"Database write to '{action['details'].get('table')}' flagged for review"
                    })
                elif action["action_type"] == "screen_navigate":
                    previous_route = action["undo_info"].get("previous_route", "/dashboard")
                    undo_results.append({
                        "action": "screen_navigate",
                        "status": "undone",
                        "detail": f"Navigate back to {previous_route}",
                        "screen_command": {"action": "navigate", "route": previous_route}
                    })
                elif action["action_type"] == "file_upload":
                    filepath = action["undo_info"].get("filepath")
                    if filepath and os.path.exists(filepath):
                        os.remove(filepath)
                    undo_results.append({
                        "action": "file_upload",
                        "status": "undone",
                        "detail": f"Removed uploaded file"
                    })
                else:
                    undo_results.append({
                        "action": action["action_type"],
                        "status": "not_supported",
                        "detail": f"Undo not implemented for {action['action_type']}"
                    })
                action["undone"] = True
            except Exception as e:
                undo_results.append({
                    "action": action["action_type"],
                    "status": "error",
                    "detail": str(e)
                })

        # Save updated actions
        path = os.path.join(UNDO_DIR, f"{task_id}.json")
        with _lock:
            with open(path, "w") as f:
                json.dump(actions, f, indent=2)

        return {"undone": True, "actions": undo_results}


# ═══════════════════════════════════════════════════════════════════
# FEEDBACK / REINFORCEMENT LEARNING
# ═══════════════════════════════════════════════════════════════════

class FeedbackManager:
    """Manages user feedback and learned preferences for reinforcement."""

    @staticmethod
    def record_feedback(task_id: str, rating: int, comment: str = "",
                        session_id: str = "", agents_used: List[str] = None,
                        user_query: str = ""):
        """
        Record user feedback for a task.
        rating: 1 (thumbs down) or 5 (thumbs up)
        """
        entry = {
            "task_id": task_id,
            "session_id": session_id,
            "rating": rating,
            "comment": comment,
            "agents_used": agents_used or [],
            "user_query": user_query,
            "timestamp": datetime.now().isoformat(),
        }
        path = os.path.join(FEEDBACK_DIR, f"{task_id}.json")
        with _lock:
            with open(path, "w") as f:
                json.dump(entry, f, indent=2)

        # Update learned preferences
        FeedbackManager._update_preferences(entry)

    @staticmethod
    def get_feedback(task_id: str) -> Optional[dict]:
        """Get feedback for a specific task."""
        path = os.path.join(FEEDBACK_DIR, f"{task_id}.json")
        with _lock:
            if os.path.exists(path):
                with open(path, "r") as f:
                    return json.load(f)
        return None

    @staticmethod
    def get_all_feedback(limit: int = 100) -> List[dict]:
        """Get all feedback entries."""
        entries = []
        with _lock:
            for fname in os.listdir(FEEDBACK_DIR):
                if fname.endswith(".json"):
                    try:
                        with open(os.path.join(FEEDBACK_DIR, fname), "r") as f:
                            entries.append(json.load(f))
                    except Exception:
                        continue
        entries.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
        return entries[:limit]

    @staticmethod
    def get_agent_performance() -> dict:
        """
        Calculate agent performance stats from feedback.
        Used by the reinforcement agent to improve planning.
        """
        all_fb = FeedbackManager.get_all_feedback(500)
        agent_stats: Dict[str, dict] = {}
        for fb in all_fb:
            for agent in fb.get("agents_used", []):
                if agent not in agent_stats:
                    agent_stats[agent] = {"total": 0, "positive": 0, "negative": 0, "avg_rating": 0}
                agent_stats[agent]["total"] += 1
                if fb["rating"] >= 4:
                    agent_stats[agent]["positive"] += 1
                else:
                    agent_stats[agent]["negative"] += 1

        for agent, stats in agent_stats.items():
            if stats["total"] > 0:
                stats["avg_rating"] = round(
                    (stats["positive"] * 5 + stats["negative"] * 1) / stats["total"], 2
                )
                stats["success_rate"] = round(stats["positive"] / stats["total"] * 100, 1)

        return agent_stats

    @staticmethod
    def get_learned_preferences() -> dict:
        """Get learned user preferences from accumulated feedback."""
        with _lock:
            if os.path.exists(LEARNING_FILE):
                try:
                    with open(LEARNING_FILE, "r") as f:
                        return json.load(f)
                except Exception:
                    pass
        return {
            "preferred_agents": {},
            "avoided_patterns": [],
            "successful_patterns": [],
            "user_preferences": [],
        }

    @staticmethod
    def _update_preferences(feedback: dict):
        """Update learned preferences based on new feedback."""
        prefs = FeedbackManager.get_learned_preferences()

        # Track agent preferences
        for agent in feedback.get("agents_used", []):
            if agent not in prefs["preferred_agents"]:
                prefs["preferred_agents"][agent] = {"score": 0, "uses": 0}
            prefs["preferred_agents"][agent]["uses"] += 1
            if feedback["rating"] >= 4:
                prefs["preferred_agents"][agent]["score"] += 1
            else:
                prefs["preferred_agents"][agent]["score"] -= 1

        # Track successful/failed patterns
        pattern = {
            "query_prefix": feedback.get("user_query", "")[:50],
            "agents": feedback.get("agents_used", []),
            "rating": feedback["rating"],
        }
        if feedback["rating"] >= 4:
            prefs["successful_patterns"].append(pattern)
            prefs["successful_patterns"] = prefs["successful_patterns"][-50:]  # keep last 50
        else:
            prefs["avoided_patterns"].append(pattern)
            prefs["avoided_patterns"] = prefs["avoided_patterns"][-50:]

        # Track explicit user preferences from comments
        if feedback.get("comment"):
            prefs["user_preferences"].append({
                "comment": feedback["comment"],
                "timestamp": feedback["timestamp"],
            })
            prefs["user_preferences"] = prefs["user_preferences"][-30:]

        with _lock:
            with open(LEARNING_FILE, "w") as f:
                json.dump(prefs, f, indent=2)


# ═══════════════════════════════════════════════════════════════════
# HELPERS
# ═══════════════════════════════════════════════════════════════════

def _save_session(session: dict):
    path = os.path.join(SESSIONS_DIR, f"{session['id']}.json")
    with _lock:
        with open(path, "w") as f:
            json.dump(session, f, indent=2, default=str)


def _load_session(session_id: str) -> Optional[dict]:
    path = os.path.join(SESSIONS_DIR, f"{session_id}.json")
    with _lock:
        if os.path.exists(path):
            try:
                with open(path, "r") as f:
                    return json.load(f)
            except Exception:
                return None
    return None


def get_context_for_planning(session_id: str) -> str:
    """
    Build a context string for the planning agent combining
    short-term memory (recent messages) and long-term memory (preferences).
    """
    parts = []

    # Short-term: recent conversation
    recent = SessionManager.get_recent_context(session_id, max_messages=6)
    if recent:
        convo_lines = []
        for m in recent:
            prefix = "User" if m["role"] == "user" else "Assistant"
            convo_lines.append(f"{prefix}: {m['content'][:300]}")
        parts.append("RECENT CONVERSATION:\n" + "\n".join(convo_lines))

    # Long-term: learned preferences
    prefs = FeedbackManager.get_learned_preferences()
    pref_notes = []
    # Highlight well-performing agents
    for agent, data in prefs.get("preferred_agents", {}).items():
        if data["uses"] >= 3 and data["score"] > 0:
            pref_notes.append(f"Agent '{agent}' has been well-received by the user.")
        elif data["uses"] >= 3 and data["score"] < 0:
            pref_notes.append(f"Agent '{agent}' has received negative feedback - use carefully.")
    # User preferences
    for p in prefs.get("user_preferences", [])[-5:]:
        pref_notes.append(f"User preference: {p['comment'][:100]}")
    if pref_notes:
        parts.append("LEARNED PREFERENCES:\n" + "\n".join(pref_notes))

    return "\n\n".join(parts) if parts else ""
