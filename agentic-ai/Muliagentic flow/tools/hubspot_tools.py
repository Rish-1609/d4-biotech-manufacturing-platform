"""
HubSpot CRM integration tools - Manage contacts, deals via HubSpot API v3.
Requires HUBSPOT_API_KEY in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

HUBSPOT_API_KEY = os.getenv("HUBSPOT_API_KEY", "")
_BASE_URL = "https://api.hubapi.com/crm/v3"


def _headers():
    return {"Authorization": f"Bearer {HUBSPOT_API_KEY}", "Content-Type": "application/json"}


def create_contact(email: str, firstname: str, lastname: str, company: str = "") -> str:
    if not HUBSPOT_API_KEY:
        return json.dumps({"status": "error", "error": "HUBSPOT_API_KEY not set in .env"})
    try:
        import requests
        url = f"{_BASE_URL}/objects/contacts"
        properties = {"email": email, "firstname": firstname, "lastname": lastname}
        if company:
            properties["company"] = company
        payload = {"properties": properties}
        resp = requests.post(url, headers=_headers(), json=payload, timeout=15)
        if resp.status_code in (200, 201):
            data = resp.json()
            return json.dumps({
                "status": "created",
                "id": data.get("id"),
                "email": email,
                "name": f"{firstname} {lastname}",
            })
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def search_contacts(query: str, limit: int = 10) -> str:
    if not HUBSPOT_API_KEY:
        return json.dumps({"status": "error", "error": "HUBSPOT_API_KEY not set in .env"})
    try:
        import requests
        url = f"{_BASE_URL}/objects/contacts/search"
        payload = {
            "query": query,
            "limit": limit,
            "properties": ["email", "firstname", "lastname", "company"],
        }
        resp = requests.post(url, headers=_headers(), json=payload, timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            contacts = []
            for r in data.get("results", []):
                props = r.get("properties", {})
                contacts.append({
                    "id": r.get("id"),
                    "email": props.get("email", ""),
                    "firstname": props.get("firstname", ""),
                    "lastname": props.get("lastname", ""),
                    "company": props.get("company", ""),
                })
            return json.dumps({"status": "success", "total": data.get("total", 0), "contacts": contacts})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_deal(name: str, amount: float, stage: str = "appointmentscheduled", pipeline: str = "default") -> str:
    if not HUBSPOT_API_KEY:
        return json.dumps({"status": "error", "error": "HUBSPOT_API_KEY not set in .env"})
    try:
        import requests
        url = f"{_BASE_URL}/objects/deals"
        payload = {
            "properties": {
                "dealname": name,
                "amount": str(amount),
                "dealstage": stage,
                "pipeline": pipeline,
            }
        }
        resp = requests.post(url, headers=_headers(), json=payload, timeout=15)
        if resp.status_code in (200, 201):
            data = resp.json()
            return json.dumps({
                "status": "created",
                "id": data.get("id"),
                "dealname": name,
                "amount": amount,
                "stage": stage,
            })
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_deals(limit: int = 10) -> str:
    if not HUBSPOT_API_KEY:
        return json.dumps({"status": "error", "error": "HUBSPOT_API_KEY not set in .env"})
    try:
        import requests
        url = f"{_BASE_URL}/objects/deals"
        params = {"limit": limit, "properties": "dealname,amount,dealstage,pipeline"}
        resp = requests.get(url, headers=_headers(), params=params, timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            deals = []
            for r in data.get("results", []):
                props = r.get("properties", {})
                deals.append({
                    "id": r.get("id"),
                    "dealname": props.get("dealname", ""),
                    "amount": props.get("amount", "0"),
                    "stage": props.get("dealstage", ""),
                    "pipeline": props.get("pipeline", ""),
                })
            return json.dumps({"status": "success", "count": len(deals), "deals": deals})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


HUBSPOT_TOOL_DEFS = [
    {"type": "function", "function": {"name": "hubspot_create_contact", "description": "Create a new contact in HubSpot CRM.", "parameters": {"type": "object", "properties": {"email": {"type": "string", "description": "Contact email address"}, "firstname": {"type": "string", "description": "First name"}, "lastname": {"type": "string", "description": "Last name"}, "company": {"type": "string", "description": "Company name (optional)"}}, "required": ["email", "firstname", "lastname"]}}},
    {"type": "function", "function": {"name": "hubspot_search_contacts", "description": "Search HubSpot contacts by query string.", "parameters": {"type": "object", "properties": {"query": {"type": "string", "description": "Search query (name, email, company, etc.)"}, "limit": {"type": "integer", "description": "Max results to return (default 10)"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "hubspot_create_deal", "description": "Create a new deal in HubSpot CRM.", "parameters": {"type": "object", "properties": {"name": {"type": "string", "description": "Deal name"}, "amount": {"type": "number", "description": "Deal amount"}, "stage": {"type": "string", "description": "Deal stage (default: appointmentscheduled)"}, "pipeline": {"type": "string", "description": "Pipeline ID (default: default)"}}, "required": ["name", "amount"]}}},
    {"type": "function", "function": {"name": "hubspot_list_deals", "description": "List deals from HubSpot CRM.", "parameters": {"type": "object", "properties": {"limit": {"type": "integer", "description": "Max deals to return (default 10)"}}}}},
]

_DISPATCH = {
    "hubspot_create_contact": lambda a: create_contact(a["email"], a["firstname"], a["lastname"], a.get("company", "")),
    "hubspot_search_contacts": lambda a: search_contacts(a["query"], a.get("limit", 10)),
    "hubspot_create_deal": lambda a: create_deal(a["name"], a["amount"], a.get("stage", "appointmentscheduled"), a.get("pipeline", "default")),
    "hubspot_list_deals": lambda a: list_deals(a.get("limit", 10)),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
