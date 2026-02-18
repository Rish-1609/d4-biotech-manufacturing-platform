"""
Tool definitions for the QuickBooks Agent.
Connects to QuickBooks Online via OAuth2 REST API for invoices, customers, accounts.
Requires: QUICKBOOKS_CLIENT_ID, QUICKBOOKS_CLIENT_SECRET, QUICKBOOKS_REFRESH_TOKEN,
          QUICKBOOKS_REALM_ID, QUICKBOOKS_ENVIRONMENT in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_headers():
    """Get QuickBooks API headers. Returns (headers, base_url, error_str)."""
    try:
        import requests
    except ImportError:
        return None, None, "requests not installed."

    client_id = os.getenv("QUICKBOOKS_CLIENT_ID", "")
    client_secret = os.getenv("QUICKBOOKS_CLIENT_SECRET", "")
    refresh_token = os.getenv("QUICKBOOKS_REFRESH_TOKEN", "")
    realm_id = os.getenv("QUICKBOOKS_REALM_ID", "")
    env = os.getenv("QUICKBOOKS_ENVIRONMENT", "sandbox")

    if not all([client_id, client_secret, refresh_token, realm_id]):
        return None, None, ("QuickBooks credentials not configured. "
                            "Set QUICKBOOKS_CLIENT_ID, QUICKBOOKS_CLIENT_SECRET, "
                            "QUICKBOOKS_REFRESH_TOKEN, QUICKBOOKS_REALM_ID in .env")

    base = "https://quickbooks.api.intuit.com" if env == "production" else "https://sandbox-quickbooks.api.intuit.com"
    base_url = f"{base}/v3/company/{realm_id}"

    # Refresh the access token
    import base64
    auth_str = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    token_resp = requests.post(
        "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer",
        headers={
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        data={"grant_type": "refresh_token", "refresh_token": refresh_token},
        timeout=15,
    )
    if not token_resp.ok:
        return None, None, f"Token refresh failed: {token_resp.status_code} {token_resp.text[:200]}"

    access_token = token_resp.json().get("access_token", "")
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    return headers, base_url, None


# ─── Tool functions ──────────────────────────────────────────────────

def quickbooks_list_invoices(max_results: int = 20) -> str:
    """List recent QuickBooks invoices."""
    headers, base_url, err = _get_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        query = f"SELECT * FROM Invoice MAXRESULTS {min(max_results, 100)}"
        resp = requests.get(f"{base_url}/query?query={query}", headers=headers, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        invoices = []
        for inv in data.get("QueryResponse", {}).get("Invoice", []):
            invoices.append({
                "id": inv.get("Id"),
                "doc_number": inv.get("DocNumber", ""),
                "customer": inv.get("CustomerRef", {}).get("name", ""),
                "total_amount": inv.get("TotalAmt", 0),
                "balance": inv.get("Balance", 0),
                "due_date": inv.get("DueDate", ""),
                "status": "Paid" if inv.get("Balance", 1) == 0 else "Open",
            })
        return json.dumps({"status": "success", "invoices": invoices, "count": len(invoices)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def quickbooks_list_customers(max_results: int = 20) -> str:
    """List QuickBooks customers."""
    headers, base_url, err = _get_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        query = f"SELECT * FROM Customer MAXRESULTS {min(max_results, 100)}"
        resp = requests.get(f"{base_url}/query?query={query}", headers=headers, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        customers = []
        for c in data.get("QueryResponse", {}).get("Customer", []):
            customers.append({
                "id": c.get("Id"),
                "display_name": c.get("DisplayName", ""),
                "company_name": c.get("CompanyName", ""),
                "email": c.get("PrimaryEmailAddr", {}).get("Address", ""),
                "phone": c.get("PrimaryPhone", {}).get("FreeFormNumber", ""),
                "balance": c.get("Balance", 0),
                "active": c.get("Active", True),
            })
        return json.dumps({"status": "success", "customers": customers, "count": len(customers)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def quickbooks_get_profit_loss(start_date: str = "", end_date: str = "") -> str:
    """Get QuickBooks Profit & Loss report."""
    headers, base_url, err = _get_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        params = {}
        if start_date:
            params["start_date"] = start_date
        if end_date:
            params["end_date"] = end_date
        resp = requests.get(f"{base_url}/reports/ProfitAndLoss", headers=headers,
                            params=params, timeout=15)
        resp.raise_for_status()
        report = resp.json()
        header = report.get("Header", {})
        rows = report.get("Rows", {}).get("Row", [])
        summary = []
        for row in rows:
            if "Summary" in row:
                summary.append({
                    "label": row.get("group", ""),
                    "amount": row.get("Summary", {}).get("ColData", [{}])[-1].get("value", "0"),
                })
        return json.dumps({"status": "success", "report": {
            "title": header.get("ReportName", "Profit and Loss"),
            "period": f"{header.get('StartPeriod', '')} to {header.get('EndPeriod', '')}",
            "currency": header.get("Currency", "USD"),
            "summary": summary,
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def quickbooks_create_invoice(customer_id: str, line_items_json: str) -> str:
    """Create a QuickBooks invoice with line items."""
    headers, base_url, err = _get_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        items = json.loads(line_items_json)
        lines = []
        for item in items:
            lines.append({
                "Amount": item.get("amount", 0),
                "DetailType": "SalesItemLineDetail",
                "Description": item.get("description", ""),
                "SalesItemLineDetail": {
                    "UnitPrice": item.get("unit_price", item.get("amount", 0)),
                    "Qty": item.get("quantity", 1),
                },
            })
        invoice_data = {
            "CustomerRef": {"value": customer_id},
            "Line": lines,
        }
        resp = requests.post(f"{base_url}/invoice", headers=headers,
                             json=invoice_data, timeout=15)
        resp.raise_for_status()
        inv = resp.json().get("Invoice", resp.json())
        return json.dumps({"status": "success", "invoice": {
            "id": inv.get("Id"),
            "doc_number": inv.get("DocNumber", ""),
            "total": inv.get("TotalAmt", 0),
            "balance": inv.get("Balance", 0),
        }})
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid line items JSON: {e}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

QUICKBOOKS_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "quickbooks_list_invoices",
        "description": "List recent QuickBooks Online invoices with amount, balance, status.",
        "parameters": {"type": "object", "properties": {
            "max_results": {"type": "integer", "description": "Max invoices to return (default 20)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "quickbooks_list_customers",
        "description": "List QuickBooks Online customers with contact info and balance.",
        "parameters": {"type": "object", "properties": {
            "max_results": {"type": "integer", "description": "Max customers to return (default 20)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "quickbooks_get_profit_loss",
        "description": "Get a Profit & Loss financial report from QuickBooks.",
        "parameters": {"type": "object", "properties": {
            "start_date": {"type": "string", "description": "Start date (YYYY-MM-DD)"},
            "end_date": {"type": "string", "description": "End date (YYYY-MM-DD)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "quickbooks_create_invoice",
        "description": "Create a new QuickBooks invoice for a customer with line items.",
        "parameters": {"type": "object", "properties": {
            "customer_id": {"type": "string", "description": "QuickBooks customer ID"},
            "line_items_json": {"type": "string", "description": "JSON array of items with description, amount, quantity, unit_price"},
        }, "required": ["customer_id", "line_items_json"]}}},
]

_DISPATCH = {
    "quickbooks_list_invoices": lambda a: quickbooks_list_invoices(a.get("max_results", 20)),
    "quickbooks_list_customers": lambda a: quickbooks_list_customers(a.get("max_results", 20)),
    "quickbooks_get_profit_loss": lambda a: quickbooks_get_profit_loss(a.get("start_date", ""), a.get("end_date", "")),
    "quickbooks_create_invoice": lambda a: quickbooks_create_invoice(a["customer_id"], a["line_items_json"]),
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
