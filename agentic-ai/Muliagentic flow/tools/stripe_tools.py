"""
Tool definitions for the Stripe Agent.
Connects via the stripe Python SDK.
Requires: STRIPE_SECRET_KEY in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_stripe():
    """Import and configure stripe SDK. Returns (stripe_module, error_str)."""
    try:
        import stripe
    except ImportError:
        return None, "stripe not installed. Run: pip install stripe"

    secret_key = os.getenv("STRIPE_SECRET_KEY", "")
    if not secret_key:
        return None, "STRIPE_SECRET_KEY not configured. Set STRIPE_SECRET_KEY in .env"

    stripe.api_key = secret_key
    return stripe, None


# ─── Tool functions ──────────────────────────────────────────────────

def stripe_list_payments(limit: int = 20, status: str = "") -> str:
    stripe, err = _get_stripe()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        params = {"limit": min(limit, 100)}
        if status:
            params["status"] = status  # e.g. "succeeded", "pending", "failed"
        # PaymentIntent is the modern Stripe object for payments
        payment_intents = stripe.PaymentIntent.list(**params)
        payments = []
        for pi in payment_intents.get("data", []):
            payments.append({
                "id": pi["id"],
                "amount": pi["amount"],
                "currency": pi["currency"],
                "status": pi["status"],
                "description": pi.get("description", ""),
                "customer": pi.get("customer", ""),
                "created": pi["created"],
                "payment_method": pi.get("payment_method", ""),
                "metadata": dict(pi.get("metadata", {})),
            })
        return json.dumps({"status": "success", "payments": payments,
                           "count": len(payments), "has_more": payment_intents.get("has_more", False)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def stripe_create_customer(name: str, email: str, description: str = "") -> str:
    stripe, err = _get_stripe()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        params = {"name": name, "email": email}
        if description:
            params["description"] = description
        customer = stripe.Customer.create(**params)
        return json.dumps({"status": "success", "customer": {
            "id": customer["id"],
            "name": customer["name"],
            "email": customer["email"],
            "description": customer.get("description", ""),
            "created": customer["created"],
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def stripe_create_invoice(customer_id: str, items_json: str,
                          auto_advance: bool = True) -> str:
    stripe, err = _get_stripe()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        items = json.loads(items_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid items JSON: {e}"})
    if not isinstance(items, list) or len(items) == 0:
        return json.dumps({"status": "error", "error": "items_json must be a non-empty JSON array of line items"})
    try:
        # Create the invoice
        invoice = stripe.Invoice.create(
            customer=customer_id,
            auto_advance=auto_advance,
        )
        # Add line items
        created_items = []
        for item in items:
            li = stripe.InvoiceItem.create(
                customer=customer_id,
                invoice=invoice["id"],
                description=item.get("description", "Line item"),
                amount=item.get("amount", 0),        # in cents
                currency=item.get("currency", "usd"),
            )
            created_items.append({"id": li["id"], "amount": li["amount"],
                                  "description": li.get("description", "")})

        # Finalize the invoice
        finalized = stripe.Invoice.finalize_invoice(invoice["id"])
        return json.dumps({"status": "success", "invoice": {
            "id": finalized["id"],
            "number": finalized.get("number", ""),
            "customer": finalized["customer"],
            "total": finalized["total"],
            "currency": finalized["currency"],
            "status": finalized["status"],
            "hosted_invoice_url": finalized.get("hosted_invoice_url", ""),
            "line_items_created": len(created_items),
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def stripe_get_balance() -> str:
    stripe, err = _get_stripe()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        balance = stripe.Balance.retrieve()
        available = [{"amount": b["amount"], "currency": b["currency"]}
                     for b in balance.get("available", [])]
        pending = [{"amount": b["amount"], "currency": b["currency"]}
                   for b in balance.get("pending", [])]
        return json.dumps({"status": "success", "balance": {
            "available": available,
            "pending": pending,
            "livemode": balance.get("livemode", False),
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

STRIPE_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "stripe_list_payments",
        "description": "List recent Stripe PaymentIntents (payments), optionally filtered by status.",
        "parameters": {"type": "object", "properties": {
            "limit": {"type": "integer", "description": "Max payments to return (default 20, max 100)"},
            "status": {"type": "string", "description": "Filter by status: succeeded, pending, failed, canceled (optional)"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "stripe_create_customer",
        "description": "Create a new Stripe customer.",
        "parameters": {"type": "object", "properties": {
            "name": {"type": "string", "description": "Customer full name"},
            "email": {"type": "string", "description": "Customer email address"},
            "description": {"type": "string", "description": "Optional description for the customer"}
        }, "required": ["name", "email"]}}},
    {"type": "function", "function": {
        "name": "stripe_create_invoice",
        "description": "Create and finalize a Stripe invoice for a customer with line items.",
        "parameters": {"type": "object", "properties": {
            "customer_id": {"type": "string", "description": "Stripe customer ID (e.g. cus_xxx)"},
            "items_json": {"type": "string", "description": "JSON array of line items, each with 'description', 'amount' (cents), 'currency'"},
            "auto_advance": {"type": "boolean", "description": "Auto-advance invoice after finalization (default true)"}
        }, "required": ["customer_id", "items_json"]}}},
    {"type": "function", "function": {
        "name": "stripe_get_balance",
        "description": "Retrieve the current Stripe account balance (available and pending).",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
]

_DISPATCH = {
    "stripe_list_payments": lambda a: stripe_list_payments(a.get("limit", 20), a.get("status", "")),
    "stripe_create_customer": lambda a: stripe_create_customer(a["name"], a["email"], a.get("description", "")),
    "stripe_create_invoice": lambda a: stripe_create_invoice(a["customer_id"], a["items_json"], a.get("auto_advance", True)),
    "stripe_get_balance": lambda a: stripe_get_balance(),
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
