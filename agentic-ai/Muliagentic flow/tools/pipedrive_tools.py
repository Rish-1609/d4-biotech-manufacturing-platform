"""
Pipedrive CRM integration tools - Manage deals, persons, search.
Requires PIPEDRIVE_API_TOKEN, PIPEDRIVE_DOMAIN in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

PIPEDRIVE_API_TOKEN = os.getenv("PIPEDRIVE_API_TOKEN", "")
PIPEDRIVE_DOMAIN = os.getenv("PIPEDRIVE_DOMAIN", "")


def _base_url():
    return f"https://{PIPEDRIVE_DOMAIN}.pipedrive.com/api/v1"


def _check_env():
    if not PIPEDRIVE_API_TOKEN or not PIPEDRIVE_DOMAIN:
        return json.dumps({"status": "error", "error": "PIPEDRIVE_API_TOKEN and PIPEDRIVE_DOMAIN must be set in .env"})
    return None


def list_deals(limit: int = 10) -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        url = f"{_base_url()}/deals"
        params = {"api_token": PIPEDRIVE_API_TOKEN, "limit": limit}
        resp = requests.get(url, params=params, timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("success"):
                deals = []
                for d in data.get("data", []) or []:
                    deals.append({
                        "id": d.get("id"),
                        "title": d.get("title", ""),
                        "value": d.get("value", 0),
                        "currency": d.get("currency", ""),
                        "status": d.get("status", ""),
                        "stage_id": d.get("stage_id"),
                    })
                return json.dumps({"status": "success", "count": len(deals), "deals": deals})
            return json.dumps({"status": "error", "error": data.get("error", "Unknown Pipedrive error")})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_deal(title: str, value: float = 0, currency: str = "USD") -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        url = f"{_base_url()}/deals"
        params = {"api_token": PIPEDRIVE_API_TOKEN}
        payload = {"title": title, "value": value, "currency": currency}
        resp = requests.post(url, params=params, json=payload, timeout=15)
        if resp.status_code in (200, 201):
            data = resp.json()
            if data.get("success"):
                d = data.get("data", {})
                return json.dumps({
                    "status": "created",
                    "id": d.get("id"),
                    "title": d.get("title", title),
                    "value": d.get("value", value),
                    "currency": d.get("currency", currency),
                })
            return json.dumps({"status": "error", "error": data.get("error", "Unknown Pipedrive error")})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_person(name: str, email: str = "", phone: str = "") -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        url = f"{_base_url()}/persons"
        params = {"api_token": PIPEDRIVE_API_TOKEN}
        payload = {"name": name}
        if email:
            payload["email"] = [{"value": email, "primary": True, "label": "work"}]
        if phone:
            payload["phone"] = [{"value": phone, "primary": True, "label": "work"}]
        resp = requests.post(url, params=params, json=payload, timeout=15)
        if resp.status_code in (200, 201):
            data = resp.json()
            if data.get("success"):
                p = data.get("data", {})
                return json.dumps({
                    "status": "created",
                    "id": p.get("id"),
                    "name": p.get("name", name),
                    "email": email,
                    "phone": phone,
                })
            return json.dumps({"status": "error", "error": data.get("error", "Unknown Pipedrive error")})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def search_pipedrive(term: str, item_type: str = "deal") -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        url = f"{_base_url()}/itemSearch"
        params = {
            "api_token": PIPEDRIVE_API_TOKEN,
            "term": term,
            "item_types": item_type,
        }
        resp = requests.get(url, params=params, timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("success"):
                items = []
                for item in (data.get("data", {}) or {}).get("items", []):
                    r = item.get("item", {})
                    items.append({
                        "id": r.get("id"),
                        "type": r.get("type", item_type),
                        "title": r.get("title", r.get("name", "")),
                        "value": r.get("value"),
                        "status": r.get("status", ""),
                    })
                return json.dumps({"status": "success", "count": len(items), "results": items})
            return json.dumps({"status": "error", "error": data.get("error", "Unknown Pipedrive error")})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


PIPEDRIVE_TOOL_DEFS = [
    {"type": "function", "function": {"name": "pipedrive_list_deals", "description": "List deals from Pipedrive CRM.", "parameters": {"type": "object", "properties": {"limit": {"type": "integer", "description": "Max deals to return (default 10)"}}}}},
    {"type": "function", "function": {"name": "pipedrive_create_deal", "description": "Create a new deal in Pipedrive.", "parameters": {"type": "object", "properties": {"title": {"type": "string", "description": "Deal title"}, "value": {"type": "number", "description": "Deal monetary value (default 0)"}, "currency": {"type": "string", "description": "Currency code (default USD)"}}, "required": ["title"]}}},
    {"type": "function", "function": {"name": "pipedrive_create_person", "description": "Create a new person/contact in Pipedrive.", "parameters": {"type": "object", "properties": {"name": {"type": "string", "description": "Person's full name"}, "email": {"type": "string", "description": "Email address (optional)"}, "phone": {"type": "string", "description": "Phone number (optional)"}}, "required": ["name"]}}},
    {"type": "function", "function": {"name": "pipedrive_search", "description": "Search Pipedrive for deals, persons, or organizations.", "parameters": {"type": "object", "properties": {"term": {"type": "string", "description": "Search term"}, "item_type": {"type": "string", "description": "Type to search: deal, person, organization (default: deal)"}}, "required": ["term"]}}},
]

_DISPATCH = {
    "pipedrive_list_deals": lambda a: list_deals(a.get("limit", 10)),
    "pipedrive_create_deal": lambda a: create_deal(a["title"], a.get("value", 0), a.get("currency", "USD")),
    "pipedrive_create_person": lambda a: create_person(a["name"], a.get("email", ""), a.get("phone", "")),
    "pipedrive_search": lambda a: search_pipedrive(a["term"], a.get("item_type", "deal")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
