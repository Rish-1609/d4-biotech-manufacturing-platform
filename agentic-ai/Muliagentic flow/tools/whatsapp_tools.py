"""
WhatsApp integration tools - Send messages and template messages via Twilio WhatsApp API.
Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

TWILIO_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_WA_FROM = os.getenv("TWILIO_WHATSAPP_FROM", "")


def send_whatsapp_message(to: str, body: str) -> str:
    """Send a WhatsApp message to a phone number via Twilio."""
    if not TWILIO_SID or not TWILIO_TOKEN:
        return json.dumps({"status": "error", "error": "TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not set in .env"})
    if not TWILIO_WA_FROM:
        return json.dumps({"status": "error", "error": "TWILIO_WHATSAPP_FROM not set in .env"})
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        wa_to = to if to.startswith("whatsapp:") else f"whatsapp:{to}"
        wa_from = TWILIO_WA_FROM if TWILIO_WA_FROM.startswith("whatsapp:") else f"whatsapp:{TWILIO_WA_FROM}"
        message = client.messages.create(body=body, from_=wa_from, to=wa_to)
        return json.dumps({"status": "sent", "sid": message.sid, "to": wa_to})
    except ImportError:
        return json.dumps({"status": "error", "error": "twilio not installed. Run: pip install twilio"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def send_whatsapp_template(to: str, template_sid: str, template_vars: str = "") -> str:
    """Send a WhatsApp template message via Twilio Content API."""
    if not TWILIO_SID or not TWILIO_TOKEN:
        return json.dumps({"status": "error", "error": "TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not set in .env"})
    if not TWILIO_WA_FROM:
        return json.dumps({"status": "error", "error": "TWILIO_WHATSAPP_FROM not set in .env"})
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        wa_to = to if to.startswith("whatsapp:") else f"whatsapp:{to}"
        wa_from = TWILIO_WA_FROM if TWILIO_WA_FROM.startswith("whatsapp:") else f"whatsapp:{TWILIO_WA_FROM}"
        kwargs = {"from_": wa_from, "to": wa_to, "content_sid": template_sid}
        if template_vars:
            try:
                vars_dict = json.loads(template_vars)
                kwargs["content_variables"] = json.dumps(vars_dict)
            except json.JSONDecodeError:
                return json.dumps({"status": "error", "error": "template_vars must be valid JSON"})
        message = client.messages.create(**kwargs)
        return json.dumps({"status": "sent", "sid": message.sid, "to": wa_to, "template_sid": template_sid})
    except ImportError:
        return json.dumps({"status": "error", "error": "twilio not installed. Run: pip install twilio"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


WHATSAPP_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_whatsapp_message", "description": "Send a WhatsApp message to a phone number via Twilio.", "parameters": {"type": "object", "properties": {"to": {"type": "string", "description": "Recipient phone number (e.g. +14155238886 or whatsapp:+14155238886)"}, "body": {"type": "string", "description": "Message text to send"}}, "required": ["to", "body"]}}},
    {"type": "function", "function": {"name": "send_whatsapp_template", "description": "Send a WhatsApp template message via Twilio Content API.", "parameters": {"type": "object", "properties": {"to": {"type": "string", "description": "Recipient phone number"}, "template_sid": {"type": "string", "description": "Twilio Content Template SID (e.g. HXXXXXXXXXXX)"}, "template_vars": {"type": "string", "description": "JSON string of template variables (optional)"}}, "required": ["to", "template_sid"]}}},
]

_DISPATCH = {
    "send_whatsapp_message": lambda a: send_whatsapp_message(a["to"], a["body"]),
    "send_whatsapp_template": lambda a: send_whatsapp_template(a["to"], a["template_sid"], a.get("template_vars", "")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
