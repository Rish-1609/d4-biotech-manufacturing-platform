"""
Telegram Bot integration tools - Send messages, get updates.
Requires TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")


def send_telegram_message(chat_id: str, text: str) -> str:
    if not TELEGRAM_BOT_TOKEN:
        return json.dumps({"status": "error", "error": "TELEGRAM_BOT_TOKEN not set in .env"})
    try:
        import requests
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
        payload = {"chat_id": chat_id or TELEGRAM_CHAT_ID, "text": text, "parse_mode": "Markdown"}
        resp = requests.post(url, json=payload, timeout=15)
        data = resp.json()
        if data.get("ok"):
            msg = data["result"]
            return json.dumps({
                "status": "sent",
                "message_id": msg["message_id"],
                "chat_id": msg["chat"]["id"],
                "date": msg["date"],
            })
        return json.dumps({"status": "error", "error": data.get("description", "Unknown Telegram error")})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_telegram_updates(limit: int = 10) -> str:
    if not TELEGRAM_BOT_TOKEN:
        return json.dumps({"status": "error", "error": "TELEGRAM_BOT_TOKEN not set in .env"})
    try:
        import requests
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUpdates"
        params = {"limit": limit}
        resp = requests.get(url, params=params, timeout=15)
        data = resp.json()
        if data.get("ok"):
            updates = []
            for u in data.get("result", []):
                msg = u.get("message", {})
                updates.append({
                    "update_id": u.get("update_id"),
                    "from": msg.get("from", {}).get("first_name", ""),
                    "chat_id": msg.get("chat", {}).get("id"),
                    "text": msg.get("text", ""),
                    "date": msg.get("date"),
                })
            return json.dumps({"status": "success", "count": len(updates), "updates": updates})
        return json.dumps({"status": "error", "error": data.get("description", "Unknown Telegram error")})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


TELEGRAM_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_telegram_message", "description": "Send a message to a Telegram chat via Bot API.", "parameters": {"type": "object", "properties": {"chat_id": {"type": "string", "description": "Telegram chat ID (defaults to TELEGRAM_CHAT_ID env var if empty)"}, "text": {"type": "string", "description": "Message text (supports Markdown)"}}, "required": ["text"]}}},
    {"type": "function", "function": {"name": "get_telegram_updates", "description": "Get recent incoming updates/messages from the Telegram bot.", "parameters": {"type": "object", "properties": {"limit": {"type": "integer", "description": "Maximum number of updates to retrieve (default 10)"}}}}},
]

_DISPATCH = {
    "send_telegram_message": lambda a: send_telegram_message(a.get("chat_id", ""), a["text"]),
    "get_telegram_updates": lambda a: get_telegram_updates(a.get("limit", 10)),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
