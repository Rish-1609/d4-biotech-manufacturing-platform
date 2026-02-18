"""
Reinforcement Tools — Feedback tracking, agent performance analysis,
and preference learning for the reinforcement agent.
"""

import json
from memory import FeedbackManager


def get_feedback_summary() -> str:
    """Get a summary of all user feedback received."""
    all_fb = FeedbackManager.get_all_feedback(100)
    if not all_fb:
        return json.dumps({"status": "no_feedback", "message": "No feedback has been received yet."})

    positive = sum(1 for f in all_fb if f["rating"] >= 4)
    negative = sum(1 for f in all_fb if f["rating"] < 4)
    comments = [f["comment"] for f in all_fb if f.get("comment")]

    return json.dumps({
        "total_feedback": len(all_fb),
        "positive": positive,
        "negative": negative,
        "satisfaction_rate": round(positive / len(all_fb) * 100, 1) if all_fb else 0,
        "recent_comments": comments[:10],
        "recent_feedback": all_fb[:5],
    }, indent=2)


def get_agent_performance() -> str:
    """Get performance statistics for each agent based on user feedback."""
    stats = FeedbackManager.get_agent_performance()
    if not stats:
        return json.dumps({"status": "no_data", "message": "No agent performance data available yet."})
    return json.dumps(stats, indent=2)


def get_learned_preferences() -> str:
    """Get learned user preferences from accumulated feedback."""
    prefs = FeedbackManager.get_learned_preferences()
    return json.dumps(prefs, indent=2)


def generate_improvement_suggestions() -> str:
    """
    Analyze feedback patterns and generate improvement suggestions
    for the planning agent to use.
    """
    stats = FeedbackManager.get_agent_performance()
    prefs = FeedbackManager.get_learned_preferences()
    all_fb = FeedbackManager.get_all_feedback(50)

    suggestions = []

    # Agent-level suggestions
    for agent, data in stats.items():
        if data.get("total", 0) >= 3:
            if data.get("success_rate", 100) < 50:
                suggestions.append(
                    f"Agent '{agent}' has low satisfaction ({data['success_rate']}%). "
                    f"Consider using alternative approaches or adding reflection steps after it."
                )
            elif data.get("success_rate", 0) > 80:
                suggestions.append(
                    f"Agent '{agent}' performs well ({data['success_rate']}% satisfaction). "
                    f"Continue using it for similar tasks."
                )

    # Pattern-level suggestions from avoided patterns
    for pattern in prefs.get("avoided_patterns", [])[-5:]:
        if pattern.get("agents"):
            suggestions.append(
                f"The combination [{', '.join(pattern['agents'])}] received negative feedback "
                f"for queries like '{pattern.get('query_prefix', '')}'. Consider alternatives."
            )

    # User preference suggestions
    for pref in prefs.get("user_preferences", [])[-5:]:
        suggestions.append(f"User preference noted: {pref['comment']}")

    if not suggestions:
        suggestions.append("No specific improvements identified yet. Continue collecting feedback.")

    return json.dumps({
        "suggestions": suggestions,
        "total_feedback_analyzed": len(all_fb),
        "agents_analyzed": len(stats),
    }, indent=2)


def record_user_feedback(task_id: str, rating: int, comment: str = "",
                         agents_used: str = "", user_query: str = "") -> str:
    """Record user feedback for learning. Rating: 1=bad, 5=good."""
    agents_list = [a.strip() for a in agents_used.split(",") if a.strip()] if agents_used else []
    FeedbackManager.record_feedback(
        task_id=task_id,
        rating=rating,
        comment=comment,
        agents_used=agents_list,
        user_query=user_query,
    )
    return json.dumps({"status": "recorded", "task_id": task_id, "rating": rating})


# ─── Tool Definitions ───────────────────────────────────────────────

REINFORCEMENT_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "get_feedback_summary",
            "description": "Get a summary of all user feedback (positive/negative counts, recent comments)",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_agent_performance",
            "description": "Get performance statistics for each agent based on user feedback (success rate, avg rating)",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_learned_preferences",
            "description": "Get learned user preferences and patterns from accumulated feedback",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "generate_improvement_suggestions",
            "description": "Analyze all feedback and generate actionable improvement suggestions for the system",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "record_user_feedback",
            "description": "Record user feedback for a task to improve future performance",
            "parameters": {
                "type": "object",
                "properties": {
                    "task_id": {"type": "string", "description": "The task ID to provide feedback for"},
                    "rating": {"type": "integer", "description": "Rating from 1 (bad) to 5 (good)"},
                    "comment": {"type": "string", "description": "Optional comment about what was good/bad"},
                    "agents_used": {"type": "string", "description": "Comma-separated agent names used in the task"},
                    "user_query": {"type": "string", "description": "The original user query"},
                },
                "required": ["task_id", "rating"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "get_feedback_summary": get_feedback_summary,
    "get_agent_performance": get_agent_performance,
    "get_learned_preferences": get_learned_preferences,
    "generate_improvement_suggestions": generate_improvement_suggestions,
    "record_user_feedback": record_user_feedback,
}


def call_tool(name: str, args: dict) -> str:
    fn = _TOOL_FN_MAP.get(name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {name}"})
    try:
        return fn(**args)
    except Exception as e:
        return json.dumps({"error": f"Tool error: {str(e)}"})
