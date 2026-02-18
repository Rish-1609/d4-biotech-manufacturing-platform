"""
Discord integration tools - Send messages and embeds to Discord channels via webhook.
Requires DISCORD_WEBHOOK_URL in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

DISCORD_WEBHOOK_URL = os.getenv("DISCORD_WEBHOOK_URL", "")

try:
    import requests as _requests
except ImportError:
    _requests = None


def send_discord_message(content: str, username: str = "", webhook_url: str = "") -> str:
    """Send a plain text message to a Discord channel via webhook."""
    if _requests is None:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    url = webhook_url or DISCORD_WEBHOOK_URL
    if not url:
        return json.dumps({"status": "error", "error": "DISCORD_WEBHOOK_URL not set in .env and no webhook_url provided"})
    try:
        payload = {"content": content}
        if username:
            payload["username"] = username
        resp = _requests.post(url, json=payload, timeout=15)
        if resp.status_code in (200, 204):
            return json.dumps({"status": "sent", "code": resp.status_code})
        return json.dumps({"status": "error", "code": resp.status_code, "detail": resp.text[:300]})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def send_discord_embed(title: str, description: str, color: int = 3447003,
                       fields: str = "", webhook_url: str = "") -> str:
    """Send an embedded message to a Discord channel via webhook."""
    if _requests is None:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    url = webhook_url or DISCORD_WEBHOOK_URL
    if not url:
        return json.dumps({"status": "error", "error": "DISCORD_WEBHOOK_URL not set in .env and no webhook_url provided"})
    try:
        embed = {"title": title, "description": description, "color": color}
        if fields:
            try:
                parsed = json.loads(fields)
                if isinstance(parsed, list):
                    embed["fields"] = [{"name": f.get("name", ""), "value": f.get("value", ""), "inline": f.get("inline", False)} for f in parsed]
            except json.JSONDecodeError:
                return json.dumps({"status": "error", "error": "fields must be a valid JSON array of {name, value, inline?}"})
        payload = {"embeds": [embed]}
        resp = _requests.post(url, json=payload, timeout=15)
        if resp.status_code in (200, 204):
            return json.dumps({"status": "sent", "code": resp.status_code})
        return json.dumps({"status": "error", "code": resp.status_code, "detail": resp.text[:300]})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


DISCORD_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_discord_message", "description": "Send a plain text message to a Discord channel via webhook.", "parameters": {"type": "object", "properties": {"content": {"type": "string", "description": "Message content to send"}, "username": {"type": "string", "description": "Override bot username (optional)"}, "webhook_url": {"type": "string", "description": "Discord webhook URL (optional, uses DISCORD_WEBHOOK_URL env var if omitted)"}}, "required": ["content"]}}},
    {"type": "function", "function": {"name": "send_discord_embed", "description": "Send an embedded message with title, description, color, and fields to a Discord channel.", "parameters": {"type": "object", "properties": {"title": {"type": "string", "description": "Embed title"}, "description": {"type": "string", "description": "Embed description text"}, "color": {"type": "integer", "description": "Embed color as decimal integer (default 3447003 = blue)"}, "fields": {"type": "string", "description": "JSON array of field objects [{\"name\": \"...\", \"value\": \"...\", \"inline\": false}] (optional)"}, "webhook_url": {"type": "string", "description": "Discord webhook URL (optional)"}}, "required": ["title", "description"]}}},
]

_DISPATCH = {
    "send_discord_message": lambda a: send_discord_message(a["content"], a.get("username", ""), a.get("webhook_url", "")),
    "send_discord_embed": lambda a: send_discord_embed(a["title"], a["description"], a.get("color", 3447003), a.get("fields", ""), a.get("webhook_url", "")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
