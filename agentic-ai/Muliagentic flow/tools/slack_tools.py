"""
Slack integration tools - Send messages, manage channels, upload files.
Requires SLACK_BOT_TOKEN in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

SLACK_TOKEN = os.getenv("SLACK_BOT_TOKEN", "")

def send_message(channel: str, text: str, thread_ts: str = "") -> str:
    try:
        from slack_sdk import WebClient
        client = WebClient(token=SLACK_TOKEN)
        kwargs = {"channel": channel, "text": text}
        if thread_ts: kwargs["thread_ts"] = thread_ts
        resp = client.chat_postMessage(**kwargs)
        return json.dumps({"status": "sent", "channel": channel, "ts": resp["ts"]})
    except ImportError:
        return json.dumps({"status": "error", "error": "slack_sdk not installed. Run: pip install slack_sdk"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def list_channels(limit: int = 50) -> str:
    try:
        from slack_sdk import WebClient
        client = WebClient(token=SLACK_TOKEN)
        resp = client.conversations_list(limit=limit, types="public_channel,private_channel")
        channels = [{"id": c["id"], "name": c["name"], "members": c.get("num_members", 0)} for c in resp["channels"]]
        return json.dumps({"status": "success", "channels": channels})
    except ImportError:
        return json.dumps({"status": "error", "error": "slack_sdk not installed"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def read_messages(channel: str, limit: int = 10) -> str:
    try:
        from slack_sdk import WebClient
        client = WebClient(token=SLACK_TOKEN)
        resp = client.conversations_history(channel=channel, limit=limit)
        msgs = [{"text": m.get("text", ""), "user": m.get("user", ""), "ts": m.get("ts", "")} for m in resp["messages"]]
        return json.dumps({"status": "success", "messages": msgs})
    except ImportError:
        return json.dumps({"status": "error", "error": "slack_sdk not installed"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def upload_file(channel: str, file_path: str, title: str = "") -> str:
    try:
        from slack_sdk import WebClient
        client = WebClient(token=SLACK_TOKEN)
        resp = client.files_upload_v2(channel=channel, file=file_path, title=title or os.path.basename(file_path))
        return json.dumps({"status": "uploaded", "file_id": resp.get("file", {}).get("id", "")})
    except ImportError:
        return json.dumps({"status": "error", "error": "slack_sdk not installed"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

SLACK_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_slack_message", "description": "Send a message to a Slack channel or thread.", "parameters": {"type": "object", "properties": {"channel": {"type": "string", "description": "Channel name or ID"}, "text": {"type": "string", "description": "Message text (supports markdown)"}, "thread_ts": {"type": "string", "description": "Thread timestamp to reply in (optional)"}}, "required": ["channel", "text"]}}},
    {"type": "function", "function": {"name": "list_slack_channels", "description": "List available Slack channels.", "parameters": {"type": "object", "properties": {"limit": {"type": "integer", "description": "Max channels to return (default 50)"}}}}},
    {"type": "function", "function": {"name": "read_slack_messages", "description": "Read recent messages from a Slack channel.", "parameters": {"type": "object", "properties": {"channel": {"type": "string", "description": "Channel name or ID"}, "limit": {"type": "integer", "description": "Number of messages (default 10)"}}, "required": ["channel"]}}},
    {"type": "function", "function": {"name": "upload_slack_file", "description": "Upload a file to a Slack channel.", "parameters": {"type": "object", "properties": {"channel": {"type": "string", "description": "Channel name or ID"}, "file_path": {"type": "string", "description": "Path to the file"}, "title": {"type": "string", "description": "File title"}}, "required": ["channel", "file_path"]}}},
]

_DISPATCH = {
    "send_slack_message": lambda a: send_message(a["channel"], a["text"], a.get("thread_ts", "")),
    "list_slack_channels": lambda a: list_channels(a.get("limit", 50)),
    "read_slack_messages": lambda a: read_messages(a["channel"], a.get("limit", 10)),
    "upload_slack_file": lambda a: upload_file(a["channel"], a["file_path"], a.get("title", "")),
}

def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})

def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
