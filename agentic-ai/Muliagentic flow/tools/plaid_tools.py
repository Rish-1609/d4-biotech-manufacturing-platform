"""
Tool definitions for the Plaid Agent.
Connects to the Plaid API for banking data: institutions, accounts, transactions, balances.
Requires: PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_plaid():
    """Import and configure plaid client. Returns (client, error_str)."""
    try:
        import plaid
        from plaid.api import plaid_api
        from plaid import configuration, api_client
    except ImportError:
        return None, "plaid-python not installed. Run: pip install plaid-python"

    client_id = os.getenv("PLAID_CLIENT_ID", "")
    secret = os.getenv("PLAID_SECRET", "")
    env = os.getenv("PLAID_ENV", "sandbox")

    if not client_id or not secret:
        return None, "PLAID_CLIENT_ID and PLAID_SECRET not configured in .env"

    host_map = {
        "sandbox": plaid.Environment.Sandbox,
        "development": plaid.Environment.Development,
        "production": plaid.Environment.Production,
    }
    host = host_map.get(env, plaid.Environment.Sandbox)

    config = configuration.Configuration(
        host=host,
        api_key={"clientId": client_id, "secret": secret},
    )
    api_c = api_client.ApiClient(config)
    client = plaid_api.PlaidApi(api_c)
    return client, None


# ─── Tool functions ──────────────────────────────────────────────────

def plaid_get_accounts(access_token: str) -> str:
    """Get accounts linked to an access token."""
    client, err = _get_plaid()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from plaid.model.accounts_get_request import AccountsGetRequest
        req = AccountsGetRequest(access_token=access_token)
        resp = client.accounts_get(req)
        accounts = []
        for a in resp.accounts:
            accounts.append({
                "account_id": a.account_id,
                "name": a.name,
                "official_name": a.official_name or "",
                "type": str(a.type),
                "subtype": str(a.subtype) if a.subtype else "",
                "balance_available": a.balances.available,
                "balance_current": a.balances.current,
                "currency": a.balances.iso_currency_code or "USD",
            })
        return json.dumps({"status": "success", "accounts": accounts, "count": len(accounts)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def plaid_get_transactions(access_token: str, start_date: str, end_date: str,
                           count: int = 50) -> str:
    """Get transactions for a date range."""
    client, err = _get_plaid()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from plaid.model.transactions_get_request import TransactionsGetRequest
        from plaid.model.transactions_get_request_options import TransactionsGetRequestOptions
        from datetime import date

        opts = TransactionsGetRequestOptions(count=min(count, 500))
        req = TransactionsGetRequest(
            access_token=access_token,
            start_date=date.fromisoformat(start_date),
            end_date=date.fromisoformat(end_date),
            options=opts,
        )
        resp = client.transactions_get(req)
        txns = []
        for t in resp.transactions:
            txns.append({
                "transaction_id": t.transaction_id,
                "date": str(t.date),
                "name": t.name or "",
                "merchant_name": t.merchant_name or "",
                "amount": t.amount,
                "currency": t.iso_currency_code or "USD",
                "category": t.category or [],
                "pending": t.pending,
            })
        return json.dumps({"status": "success", "transactions": txns,
                           "count": len(txns), "total_transactions": resp.total_transactions})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def plaid_get_balance(access_token: str) -> str:
    """Get real-time balance for all accounts."""
    client, err = _get_plaid()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from plaid.model.accounts_balance_get_request import AccountsBalanceGetRequest
        req = AccountsBalanceGetRequest(access_token=access_token)
        resp = client.accounts_balance_get(req)
        balances = []
        for a in resp.accounts:
            balances.append({
                "account_id": a.account_id,
                "name": a.name,
                "available": a.balances.available,
                "current": a.balances.current,
                "limit": a.balances.limit,
                "currency": a.balances.iso_currency_code or "USD",
            })
        return json.dumps({"status": "success", "balances": balances})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def plaid_search_institutions(query: str, count: int = 10) -> str:
    """Search for financial institutions by name."""
    client, err = _get_plaid()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from plaid.model.institutions_search_request import InstitutionsSearchRequest
        from plaid.model.products import Products
        from plaid.model.country_code import CountryCode

        req = InstitutionsSearchRequest(
            query=query,
            products=[Products("transactions")],
            country_codes=[CountryCode("US")],
        )
        resp = client.institutions_search(req)
        institutions = []
        for inst in resp.institutions:
            institutions.append({
                "institution_id": inst.institution_id,
                "name": inst.name,
                "products": [str(p) for p in (inst.products or [])],
            })
        return json.dumps({"status": "success", "institutions": institutions[:count]})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

PLAID_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "plaid_get_accounts",
        "description": "Get bank accounts linked via Plaid with balances and types.",
        "parameters": {"type": "object", "properties": {
            "access_token": {"type": "string", "description": "Plaid access token for the linked institution"},
        }, "required": ["access_token"]}}},
    {"type": "function", "function": {
        "name": "plaid_get_transactions",
        "description": "Get bank transactions for a date range. Returns merchant, amount, category.",
        "parameters": {"type": "object", "properties": {
            "access_token": {"type": "string", "description": "Plaid access token"},
            "start_date": {"type": "string", "description": "Start date (YYYY-MM-DD)"},
            "end_date": {"type": "string", "description": "End date (YYYY-MM-DD)"},
            "count": {"type": "integer", "description": "Max transactions to return (default 50)"},
        }, "required": ["access_token", "start_date", "end_date"]}}},
    {"type": "function", "function": {
        "name": "plaid_get_balance",
        "description": "Get real-time account balances (available, current, limit) from Plaid.",
        "parameters": {"type": "object", "properties": {
            "access_token": {"type": "string", "description": "Plaid access token"},
        }, "required": ["access_token"]}}},
    {"type": "function", "function": {
        "name": "plaid_search_institutions",
        "description": "Search for financial institutions (banks, credit unions) by name.",
        "parameters": {"type": "object", "properties": {
            "query": {"type": "string", "description": "Institution name to search for"},
            "count": {"type": "integer", "description": "Max results (default 10)"},
        }, "required": ["query"]}}},
]

_DISPATCH = {
    "plaid_get_accounts": lambda a: plaid_get_accounts(a["access_token"]),
    "plaid_get_transactions": lambda a: plaid_get_transactions(a["access_token"], a["start_date"], a["end_date"], a.get("count", 50)),
    "plaid_get_balance": lambda a: plaid_get_balance(a["access_token"]),
    "plaid_search_institutions": lambda a: plaid_search_institutions(a["query"], a.get("count", 10)),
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
