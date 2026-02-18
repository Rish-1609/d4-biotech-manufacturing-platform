"""
Microsoft Teams integration tools - Send messages, list channels/teams, manage meetings.
Requires MS_TEAMS_WEBHOOK_URL or MS_GRAPH_TOKEN in .env
"""
import os, json, requests as req_lib
from dotenv import load_dotenv
load_dotenv()

WEBHOOK_URL = os.getenv("MS_TEAMS_WEBHOOK_URL", "")
GRAPH_TOKEN = os.getenv("MS_GRAPH_TOKEN", "")
GRAPH_BASE = "https://graph.microsoft.com/v1.0"

def _headers():
    return {"Authorization": f"Bearer {GRAPH_TOKEN}", "Content-Type": "application/json"}

def send_message(channel_or_webhook: str, text: str) -> str:
    try:
        if channel_or_webhook.startswith("http"):
            resp = req_lib.post(channel_or_webhook, json={"text": text}, timeout=15)
            return json.dumps({"status": "sent" if resp.ok else "error", "code": resp.status_code})
        elif WEBHOOK_URL:
            resp = req_lib.post(WEBHOOK_URL, json={"text": text}, timeout=15)
            return json.dumps({"status": "sent" if resp.ok else "error", "code": resp.status_code})
        else:
            return json.dumps({"status": "error", "error": "No MS_TEAMS_WEBHOOK_URL or valid URL provided"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def list_teams() -> str:
    try:
        resp = req_lib.get(f"{GRAPH_BASE}/me/joinedTeams", headers=_headers(), timeout=15)
        if resp.ok:
            teams = [{"id": t["id"], "name": t["displayName"]} for t in resp.json().get("value", [])]
            return json.dumps({"status": "success", "teams": teams})
        return json.dumps({"status": "error", "error": f"HTTP {resp.status_code}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def list_channels(team_id: str) -> str:
    try:
        resp = req_lib.get(f"{GRAPH_BASE}/teams/{team_id}/channels", headers=_headers(), timeout=15)
        if resp.ok:
            channels = [{"id": c["id"], "name": c["displayName"]} for c in resp.json().get("value", [])]
            return json.dumps({"status": "success", "channels": channels})
        return json.dumps({"status": "error", "error": f"HTTP {resp.status_code}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def create_meeting(subject: str, start_time: str, end_time: str, attendees: str = "") -> str:
    try:
        body = {"subject": subject, "start": {"dateTime": start_time, "timeZone": "UTC"}, "end": {"dateTime": end_time, "timeZone": "UTC"}}
        if attendees:
            body["attendees"] = [{"emailAddress": {"address": e.strip()}, "type": "required"} for e in attendees.split(",")]
        resp = req_lib.post(f"{GRAPH_BASE}/me/onlineMeetings", headers=_headers(), json=body, timeout=15)
        if resp.ok:
            data = resp.json()
            return json.dumps({"status": "created", "join_url": data.get("joinWebUrl", ""), "id": data.get("id", "")})
        return json.dumps({"status": "error", "error": f"HTTP {resp.status_code}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

TEAMS_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_teams_message", "description": "Send a message to a Microsoft Teams channel via webhook or Graph API.", "parameters": {"type": "object", "properties": {"channel_or_webhook": {"type": "string", "description": "Webhook URL or channel identifier"}, "text": {"type": "string", "description": "Message text"}}, "required": ["channel_or_webhook", "text"]}}},
    {"type": "function", "function": {"name": "list_teams", "description": "List joined Microsoft Teams.", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "list_teams_channels", "description": "List channels in a Microsoft Team.", "parameters": {"type": "object", "properties": {"team_id": {"type": "string", "description": "Team ID"}}, "required": ["team_id"]}}},
    {"type": "function", "function": {"name": "create_teams_meeting", "description": "Create an online Teams meeting.", "parameters": {"type": "object", "properties": {"subject": {"type": "string"}, "start_time": {"type": "string", "description": "ISO datetime"}, "end_time": {"type": "string", "description": "ISO datetime"}, "attendees": {"type": "string", "description": "Comma-separated emails"}}, "required": ["subject", "start_time", "end_time"]}}},
]

_DISPATCH = {
    "send_teams_message": lambda a: send_message(a["channel_or_webhook"], a["text"]),
    "list_teams": lambda a: list_teams(),
    "list_teams_channels": lambda a: list_channels(a["team_id"]),
    "create_teams_meeting": lambda a: create_meeting(a["subject"], a["start_time"], a["end_time"], a.get("attendees", "")),
}

def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})

def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
