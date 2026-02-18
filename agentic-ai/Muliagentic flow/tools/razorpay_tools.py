"""
Tool definitions for the Razorpay Agent.
Connects to Razorpay payment gateway API for payments, orders, refunds, customers.
Requires: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_razorpay():
    """Import and configure razorpay SDK. Returns (client, error_str)."""
    try:
        import razorpay
    except ImportError:
        return None, "razorpay not installed. Run: pip install razorpay"

    key_id = os.getenv("RAZORPAY_KEY_ID", "")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "")
    if not key_id or not key_secret:
        return None, "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET not configured in .env"

    client = razorpay.Client(auth=(key_id, key_secret))
    return client, None


# ─── Tool functions ──────────────────────────────────────────────────

def razorpay_list_payments(count: int = 20, skip: int = 0) -> str:
    """List recent Razorpay payments."""
    client, err = _get_razorpay()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        payments = client.payment.all({"count": min(count, 100), "skip": skip})
        items = []
        for p in payments.get("items", []):
            items.append({
                "id": p.get("id"),
                "amount": p.get("amount", 0),
                "currency": p.get("currency", "INR"),
                "status": p.get("status"),
                "method": p.get("method"),
                "email": p.get("email", ""),
                "contact": p.get("contact", ""),
                "description": p.get("description", ""),
                "created_at": p.get("created_at"),
            })
        return json.dumps({"status": "success", "payments": items, "count": len(items)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def razorpay_create_order(amount: int, currency: str = "INR",
                          receipt: str = "", notes_json: str = "{}") -> str:
    """Create a new Razorpay order. Amount is in paise (100 paise = ₹1)."""
    client, err = _get_razorpay()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        notes = json.loads(notes_json) if notes_json else {}
        data = {"amount": amount, "currency": currency, "notes": notes}
        if receipt:
            data["receipt"] = receipt
        order = client.order.create(data=data)
        return json.dumps({"status": "success", "order": {
            "id": order.get("id"),
            "amount": order.get("amount"),
            "currency": order.get("currency"),
            "status": order.get("status"),
            "receipt": order.get("receipt", ""),
            "created_at": order.get("created_at"),
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def razorpay_fetch_payment(payment_id: str) -> str:
    """Fetch details of a specific payment."""
    client, err = _get_razorpay()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        p = client.payment.fetch(payment_id)
        return json.dumps({"status": "success", "payment": {
            "id": p.get("id"),
            "amount": p.get("amount"),
            "currency": p.get("currency"),
            "status": p.get("status"),
            "method": p.get("method"),
            "email": p.get("email", ""),
            "contact": p.get("contact", ""),
            "description": p.get("description", ""),
            "refund_status": p.get("refund_status"),
            "captured": p.get("captured"),
            "created_at": p.get("created_at"),
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def razorpay_create_refund(payment_id: str, amount: int = 0, notes_json: str = "{}") -> str:
    """Create a refund for a payment. Amount in paise; 0 = full refund."""
    client, err = _get_razorpay()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        notes = json.loads(notes_json) if notes_json else {}
        data = {"notes": notes}
        if amount > 0:
            data["amount"] = amount
        refund = client.payment.refund(payment_id, data)
        return json.dumps({"status": "success", "refund": {
            "id": refund.get("id"),
            "payment_id": refund.get("payment_id"),
            "amount": refund.get("amount"),
            "currency": refund.get("currency"),
            "status": refund.get("status"),
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def razorpay_list_customers(count: int = 20) -> str:
    """List Razorpay customers."""
    client, err = _get_razorpay()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        customers = client.customer.all({"count": min(count, 100)})
        items = []
        for c in customers.get("items", []):
            items.append({
                "id": c.get("id"),
                "name": c.get("name", ""),
                "email": c.get("email", ""),
                "contact": c.get("contact", ""),
                "created_at": c.get("created_at"),
            })
        return json.dumps({"status": "success", "customers": items, "count": len(items)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

RAZORPAY_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "razorpay_list_payments",
        "description": "List recent Razorpay payments with status, method, and amount.",
        "parameters": {"type": "object", "properties": {
            "count": {"type": "integer", "description": "Number of payments to return (default 20, max 100)"},
            "skip": {"type": "integer", "description": "Number of payments to skip for pagination"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "razorpay_create_order",
        "description": "Create a new Razorpay order. Amount is in paise (100 paise = ₹1).",
        "parameters": {"type": "object", "properties": {
            "amount": {"type": "integer", "description": "Amount in paise (e.g. 50000 = ₹500)"},
            "currency": {"type": "string", "description": "Currency code (default INR)"},
            "receipt": {"type": "string", "description": "Receipt ID for tracking"},
            "notes_json": {"type": "string", "description": "JSON object of notes/metadata"},
        }, "required": ["amount"]}}},
    {"type": "function", "function": {
        "name": "razorpay_fetch_payment",
        "description": "Fetch details of a specific Razorpay payment by ID.",
        "parameters": {"type": "object", "properties": {
            "payment_id": {"type": "string", "description": "Razorpay payment ID (pay_xxx)"},
        }, "required": ["payment_id"]}}},
    {"type": "function", "function": {
        "name": "razorpay_create_refund",
        "description": "Create a refund for a Razorpay payment. Amount in paise; 0 for full refund.",
        "parameters": {"type": "object", "properties": {
            "payment_id": {"type": "string", "description": "Payment ID to refund"},
            "amount": {"type": "integer", "description": "Refund amount in paise (0 = full refund)"},
            "notes_json": {"type": "string", "description": "JSON object of notes"},
        }, "required": ["payment_id"]}}},
    {"type": "function", "function": {
        "name": "razorpay_list_customers",
        "description": "List Razorpay customers.",
        "parameters": {"type": "object", "properties": {
            "count": {"type": "integer", "description": "Number of customers (default 20)"},
        }, "required": []}}},
]

_DISPATCH = {
    "razorpay_list_payments": lambda a: razorpay_list_payments(a.get("count", 20), a.get("skip", 0)),
    "razorpay_create_order": lambda a: razorpay_create_order(a["amount"], a.get("currency", "INR"), a.get("receipt", ""), a.get("notes_json", "{}")),
    "razorpay_fetch_payment": lambda a: razorpay_fetch_payment(a["payment_id"]),
    "razorpay_create_refund": lambda a: razorpay_create_refund(a["payment_id"], a.get("amount", 0), a.get("notes_json", "{}")),
    "razorpay_list_customers": lambda a: razorpay_list_customers(a.get("count", 20)),
}


def handle_tool_call(tc) -> str:
    name = tc.function.name
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(name)
    if fn:
        return fn(args)
    return json.dumps({"status": "error", "error": f"Unknown tool: {name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
