"""
Confluence integration tools - Search content, get/create pages, list spaces.
Requires CONFLUENCE_URL, CONFLUENCE_EMAIL, CONFLUENCE_API_TOKEN in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

CONFLUENCE_URL = os.getenv("CONFLUENCE_URL", "").rstrip("/")
CONFLUENCE_EMAIL = os.getenv("CONFLUENCE_EMAIL", "")
CONFLUENCE_API_TOKEN = os.getenv("CONFLUENCE_API_TOKEN", "")


def _auth():
    """Return HTTPBasicAuth for Confluence Cloud."""
    from requests.auth import HTTPBasicAuth
    return HTTPBasicAuth(CONFLUENCE_EMAIL, CONFLUENCE_API_TOKEN)


def _check_env():
    """Return an error JSON string if required env vars are missing, else None."""
    if not CONFLUENCE_URL:
        return json.dumps({"status": "error", "error": "CONFLUENCE_URL not set in .env"})
    if not CONFLUENCE_EMAIL or not CONFLUENCE_API_TOKEN:
        return json.dumps({"status": "error", "error": "CONFLUENCE_EMAIL / CONFLUENCE_API_TOKEN not set in .env"})
    return None


def search_content(query: str, limit: int = 10) -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        resp = requests.get(
            f"{CONFLUENCE_URL}/rest/api/content/search",
            params={"cql": query, "limit": limit},
            auth=_auth(),
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        results = []
        for item in data.get("results", []):
            results.append({
                "id": item.get("id"),
                "type": item.get("type"),
                "title": item.get("title", ""),
                "status": item.get("status", ""),
                "url": f"{CONFLUENCE_URL}{item.get('_links', {}).get('webui', '')}",
            })
        return json.dumps({"status": "success", "query": query, "count": len(results), "results": results})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_page(page_id: str) -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        resp = requests.get(
            f"{CONFLUENCE_URL}/rest/api/content/{page_id}",
            params={"expand": "body.storage,version,space"},
            auth=_auth(),
            timeout=30,
        )
        resp.raise_for_status()
        page = resp.json()
        return json.dumps({
            "status": "success",
            "id": page.get("id"),
            "type": page.get("type"),
            "title": page.get("title", ""),
            "space_key": page.get("space", {}).get("key", ""),
            "version": page.get("version", {}).get("number", 0),
            "body_html": page.get("body", {}).get("storage", {}).get("value", ""),
            "url": f"{CONFLUENCE_URL}{page.get('_links', {}).get('webui', '')}",
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_page(space_key: str, title: str, body_html: str) -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        payload = {
            "type": "page",
            "title": title,
            "space": {"key": space_key},
            "body": {
                "storage": {
                    "value": body_html,
                    "representation": "storage",
                }
            },
        }
        resp = requests.post(
            f"{CONFLUENCE_URL}/rest/api/content",
            json=payload,
            auth=_auth(),
            headers={"Content-Type": "application/json"},
            timeout=30,
        )
        resp.raise_for_status()
        page = resp.json()
        return json.dumps({
            "status": "created",
            "id": page.get("id"),
            "title": page.get("title", ""),
            "space_key": space_key,
            "url": f"{CONFLUENCE_URL}{page.get('_links', {}).get('webui', '')}",
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_spaces(limit: int = 10) -> str:
    err = _check_env()
    if err:
        return err
    try:
        import requests
        resp = requests.get(
            f"{CONFLUENCE_URL}/rest/api/space",
            params={"limit": limit},
            auth=_auth(),
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        spaces = []
        for s in data.get("results", []):
            spaces.append({
                "id": s.get("id"),
                "key": s.get("key"),
                "name": s.get("name", ""),
                "type": s.get("type", ""),
                "url": f"{CONFLUENCE_URL}{s.get('_links', {}).get('webui', '')}",
            })
        return json.dumps({"status": "success", "count": len(spaces), "spaces": spaces})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


CONFLUENCE_TOOL_DEFS = [
    {"type": "function", "function": {"name": "confluence_search_content", "description": "Search Confluence content using CQL (Confluence Query Language).", "parameters": {"type": "object", "properties": {"query": {"type": "string", "description": "CQL query string (e.g. \"type=page AND text~'release notes'\")"}, "limit": {"type": "integer", "description": "Maximum number of results to return (default 10)"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "confluence_get_page", "description": "Retrieve a Confluence page by ID, including its body HTML.", "parameters": {"type": "object", "properties": {"page_id": {"type": "string", "description": "The Confluence page ID"}}, "required": ["page_id"]}}},
    {"type": "function", "function": {"name": "confluence_create_page", "description": "Create a new page in a Confluence space.", "parameters": {"type": "object", "properties": {"space_key": {"type": "string", "description": "The space key (e.g. 'ENG', 'DOCS')"}, "title": {"type": "string", "description": "Page title"}, "body_html": {"type": "string", "description": "Page body in Confluence storage format (XHTML)"}}, "required": ["space_key", "title", "body_html"]}}},
    {"type": "function", "function": {"name": "confluence_list_spaces", "description": "List available Confluence spaces.", "parameters": {"type": "object", "properties": {"limit": {"type": "integer", "description": "Maximum number of spaces to return (default 10)"}}}}},
]

_DISPATCH = {
    "confluence_search_content": lambda a: search_content(a["query"], a.get("limit", 10)),
    "confluence_get_page": lambda a: get_page(a["page_id"]),
    "confluence_create_page": lambda a: create_page(a["space_key"], a["title"], a["body_html"]),
    "confluence_list_spaces": lambda a: list_spaces(a.get("limit", 10)),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
