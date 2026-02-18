"""
Twilio SMS tools - Send SMS messages and look up phone number info via Twilio.
Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_SMS_FROM in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

TWILIO_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_SMS_FROM = os.getenv("TWILIO_SMS_FROM", "")


def send_sms(to: str, body: str) -> str:
    """Send an SMS message via Twilio."""
    if not TWILIO_SID or not TWILIO_TOKEN:
        return json.dumps({"status": "error", "error": "TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not set in .env"})
    if not TWILIO_SMS_FROM:
        return json.dumps({"status": "error", "error": "TWILIO_SMS_FROM not set in .env"})
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        message = client.messages.create(body=body, from_=TWILIO_SMS_FROM, to=to)
        return json.dumps({"status": "sent", "sid": message.sid, "to": to, "from": TWILIO_SMS_FROM})
    except ImportError:
        return json.dumps({"status": "error", "error": "twilio not installed. Run: pip install twilio"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def lookup_phone(phone_number: str, lookup_type: str = "carrier") -> str:
    """Look up information about a phone number via Twilio Lookup API."""
    if not TWILIO_SID or not TWILIO_TOKEN:
        return json.dumps({"status": "error", "error": "TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not set in .env"})
    try:
        from twilio.rest import Client
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        phone = client.lookups.v2.phone_numbers(phone_number).fetch(
            fields=lookup_type
        )
        result = {
            "status": "success",
            "phone_number": phone.phone_number,
            "country_code": phone.country_code,
            "national_format": getattr(phone, "national_format", ""),
            "valid": getattr(phone, "valid", None),
        }
        if hasattr(phone, "carrier") and phone.carrier:
            result["carrier"] = phone.carrier
        if hasattr(phone, "caller_name") and phone.caller_name:
            result["caller_name"] = phone.caller_name
        return json.dumps(result)
    except ImportError:
        return json.dumps({"status": "error", "error": "twilio not installed. Run: pip install twilio"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


SMS_TOOL_DEFS = [
    {"type": "function", "function": {"name": "send_sms", "description": "Send an SMS message to a phone number via Twilio.", "parameters": {"type": "object", "properties": {"to": {"type": "string", "description": "Recipient phone number in E.164 format (e.g. +14155238886)"}, "body": {"type": "string", "description": "SMS message text"}}, "required": ["to", "body"]}}},
    {"type": "function", "function": {"name": "lookup_phone", "description": "Look up carrier, caller name, or other info about a phone number via Twilio Lookup API.", "parameters": {"type": "object", "properties": {"phone_number": {"type": "string", "description": "Phone number in E.164 format"}, "lookup_type": {"type": "string", "description": "Lookup fields: carrier, caller_name, line_type_intelligence (default: carrier)"}}, "required": ["phone_number"]}}},
]

_DISPATCH = {
    "send_sms": lambda a: send_sms(a["to"], a["body"]),
    "lookup_phone": lambda a: lookup_phone(a["phone_number"], a.get("lookup_type", "carrier")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
