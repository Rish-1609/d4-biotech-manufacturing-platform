"""
Tool definitions for the Xero Agent.
Connects to Xero accounting API via OAuth2 for invoices, contacts, accounts, reports.
Requires: XERO_CLIENT_ID, XERO_CLIENT_SECRET, XERO_REFRESH_TOKEN, XERO_TENANT_ID in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_xero_headers():
    """Refresh Xero OAuth2 token and return headers. Returns (headers, error_str)."""
    try:
        import requests
    except ImportError:
        return None, "requests not installed."

    client_id = os.getenv("XERO_CLIENT_ID", "")
    client_secret = os.getenv("XERO_CLIENT_SECRET", "")
    refresh_token = os.getenv("XERO_REFRESH_TOKEN", "")
    tenant_id = os.getenv("XERO_TENANT_ID", "")

    if not all([client_id, client_secret, refresh_token, tenant_id]):
        return None, ("Xero credentials not configured. Set XERO_CLIENT_ID, "
                      "XERO_CLIENT_SECRET, XERO_REFRESH_TOKEN, XERO_TENANT_ID in .env")

    import base64
    auth_str = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    token_resp = requests.post(
        "https://identity.xero.com/connect/token",
        headers={"Authorization": f"Basic {auth_str}",
                 "Content-Type": "application/x-www-form-urlencoded"},
        data={"grant_type": "refresh_token", "refresh_token": refresh_token},
        timeout=15,
    )
    if not token_resp.ok:
        return None, f"Token refresh failed: {token_resp.status_code}"

    access_token = token_resp.json().get("access_token", "")
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Xero-Tenant-Id": tenant_id,
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    return headers, None


_XERO_API = "https://api.xero.com/api.xro/2.0"


def xero_list_invoices(status: str = "", page: int = 1) -> str:
    """List Xero invoices, optionally filtered by status."""
    headers, err = _get_xero_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        params = {"page": page}
        url = f"{_XERO_API}/Invoices"
        if status:
            params["Statuses"] = status
        resp = requests.get(url, headers=headers, params=params, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        invoices = []
        for inv in data.get("Invoices", []):
            invoices.append({
                "invoice_id": inv.get("InvoiceID"),
                "invoice_number": inv.get("InvoiceNumber", ""),
                "type": inv.get("Type", ""),
                "contact": inv.get("Contact", {}).get("Name", ""),
                "total": inv.get("Total", 0),
                "amount_due": inv.get("AmountDue", 0),
                "status": inv.get("Status", ""),
                "date": inv.get("DateString", ""),
                "due_date": inv.get("DueDateString", ""),
                "currency": inv.get("CurrencyCode", ""),
            })
        return json.dumps({"status": "success", "invoices": invoices, "count": len(invoices)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def xero_list_contacts(page: int = 1) -> str:
    """List Xero contacts (customers/suppliers)."""
    headers, err = _get_xero_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        resp = requests.get(f"{_XERO_API}/Contacts", headers=headers,
                            params={"page": page}, timeout=15)
        resp.raise_for_status()
        contacts = []
        for c in resp.json().get("Contacts", []):
            contacts.append({
                "contact_id": c.get("ContactID"),
                "name": c.get("Name", ""),
                "email": c.get("EmailAddress", ""),
                "phone": (c.get("Phones", [{}])[0].get("PhoneNumber", "") if c.get("Phones") else ""),
                "is_customer": c.get("IsCustomer", False),
                "is_supplier": c.get("IsSupplier", False),
                "balance": c.get("Balances", {}).get("AccountsReceivable", {}).get("Outstanding", 0),
            })
        return json.dumps({"status": "success", "contacts": contacts, "count": len(contacts)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def xero_get_profit_loss(from_date: str = "", to_date: str = "") -> str:
    """Get Xero Profit and Loss report."""
    headers, err = _get_xero_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        params = {}
        if from_date:
            params["fromDate"] = from_date
        if to_date:
            params["toDate"] = to_date
        resp = requests.get(f"{_XERO_API}/Reports/ProfitAndLoss", headers=headers,
                            params=params, timeout=15)
        resp.raise_for_status()
        report = resp.json().get("Reports", [{}])[0]
        rows = []
        for section in report.get("Rows", []):
            for row in section.get("Rows", []):
                cells = row.get("Cells", [])
                if len(cells) >= 2:
                    rows.append({
                        "label": cells[0].get("Value", ""),
                        "amount": cells[1].get("Value", "0"),
                    })
        return json.dumps({"status": "success", "report": {
            "title": report.get("ReportName", "Profit and Loss"),
            "date": report.get("ReportDate", ""),
            "rows": rows,
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def xero_get_balance_sheet() -> str:
    """Get Xero Balance Sheet report."""
    headers, err = _get_xero_headers()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import requests
        resp = requests.get(f"{_XERO_API}/Reports/BalanceSheet", headers=headers, timeout=15)
        resp.raise_for_status()
        report = resp.json().get("Reports", [{}])[0]
        sections = []
        for section in report.get("Rows", []):
            title = section.get("Title", "")
            items = []
            for row in section.get("Rows", []):
                cells = row.get("Cells", [])
                if len(cells) >= 2:
                    items.append({"label": cells[0].get("Value", ""), "amount": cells[1].get("Value", "0")})
            if title or items:
                sections.append({"section": title, "items": items})
        return json.dumps({"status": "success", "report": {
            "title": report.get("ReportName", "Balance Sheet"),
            "sections": sections,
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

XERO_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "xero_list_invoices",
        "description": "List Xero invoices with amounts, status, contact, and due dates.",
        "parameters": {"type": "object", "properties": {
            "status": {"type": "string", "description": "Filter: DRAFT, SUBMITTED, AUTHORISED, PAID, VOIDED"},
            "page": {"type": "integer", "description": "Page number (default 1)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "xero_list_contacts",
        "description": "List Xero contacts (customers and suppliers) with balances.",
        "parameters": {"type": "object", "properties": {
            "page": {"type": "integer", "description": "Page number (default 1)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "xero_get_profit_loss",
        "description": "Get Xero Profit and Loss financial report for a date range.",
        "parameters": {"type": "object", "properties": {
            "from_date": {"type": "string", "description": "Start date (YYYY-MM-DD)"},
            "to_date": {"type": "string", "description": "End date (YYYY-MM-DD)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "xero_get_balance_sheet",
        "description": "Get Xero Balance Sheet financial report.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
]

_DISPATCH = {
    "xero_list_invoices": lambda a: xero_list_invoices(a.get("status", ""), a.get("page", 1)),
    "xero_list_contacts": lambda a: xero_list_contacts(a.get("page", 1)),
    "xero_get_profit_loss": lambda a: xero_get_profit_loss(a.get("from_date", ""), a.get("to_date", "")),
    "xero_get_balance_sheet": lambda a: xero_get_balance_sheet(),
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
