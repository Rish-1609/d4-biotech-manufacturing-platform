"""
Notion integration tools - Search pages, get/create pages, query databases.
Requires NOTION_API_KEY in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

NOTION_API_KEY = os.getenv("NOTION_API_KEY", "")
NOTION_BASE_URL = "https://api.notion.com/v1"


def _headers():
    """Return Notion API request headers."""
    return {
        "Authorization": f"Bearer {NOTION_API_KEY}",
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
    }


def search_pages(query: str, page_size: int = 10) -> str:
    if not NOTION_API_KEY:
        return json.dumps({"status": "error", "error": "NOTION_API_KEY not set in .env"})
    try:
        import requests
        resp = requests.post(
            f"{NOTION_BASE_URL}/search",
            headers=_headers(),
            json={"query": query, "page_size": page_size},
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        results = []
        for item in data.get("results", []):
            title = ""
            props = item.get("properties", {})
            for prop in props.values():
                if prop.get("type") == "title":
                    title_parts = prop.get("title", [])
                    title = "".join(t.get("plain_text", "") for t in title_parts)
                    break
            results.append({
                "id": item.get("id"),
                "object": item.get("object"),
                "title": title,
                "url": item.get("url", ""),
                "created_time": item.get("created_time", ""),
                "last_edited_time": item.get("last_edited_time", ""),
            })
        return json.dumps({"status": "success", "query": query, "count": len(results), "results": results})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_page(page_id: str) -> str:
    if not NOTION_API_KEY:
        return json.dumps({"status": "error", "error": "NOTION_API_KEY not set in .env"})
    try:
        import requests
        resp = requests.get(
            f"{NOTION_BASE_URL}/pages/{page_id}",
            headers=_headers(),
            timeout=30,
        )
        resp.raise_for_status()
        page = resp.json()
        title = ""
        props = page.get("properties", {})
        for prop in props.values():
            if prop.get("type") == "title":
                title_parts = prop.get("title", [])
                title = "".join(t.get("plain_text", "") for t in title_parts)
                break
        return json.dumps({
            "status": "success",
            "id": page.get("id"),
            "object": page.get("object"),
            "title": title,
            "url": page.get("url", ""),
            "created_time": page.get("created_time", ""),
            "last_edited_time": page.get("last_edited_time", ""),
            "properties": props,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_page(parent_id: str, title: str, content: str = "") -> str:
    if not NOTION_API_KEY:
        return json.dumps({"status": "error", "error": "NOTION_API_KEY not set in .env"})
    try:
        import requests
        body = {
            "parent": {"database_id": parent_id},
            "properties": {
                "title": {
                    "title": [{"text": {"content": title}}]
                }
            },
        }
        if content:
            body["children"] = [
                {
                    "object": "block",
                    "type": "paragraph",
                    "paragraph": {
                        "rich_text": [{"type": "text", "text": {"content": content}}]
                    },
                }
            ]
        resp = requests.post(
            f"{NOTION_BASE_URL}/pages",
            headers=_headers(),
            json=body,
            timeout=30,
        )
        resp.raise_for_status()
        page = resp.json()
        return json.dumps({
            "status": "created",
            "id": page.get("id"),
            "url": page.get("url", ""),
            "parent_id": parent_id,
            "title": title,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def query_database(database_id: str, filter_json: str = "") -> str:
    if not NOTION_API_KEY:
        return json.dumps({"status": "error", "error": "NOTION_API_KEY not set in .env"})
    try:
        import requests
        payload = {}
        if filter_json:
            payload["filter"] = json.loads(filter_json)
        resp = requests.post(
            f"{NOTION_BASE_URL}/databases/{database_id}/query",
            headers=_headers(),
            json=payload,
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        results = []
        for item in data.get("results", []):
            title = ""
            props = item.get("properties", {})
            for prop in props.values():
                if prop.get("type") == "title":
                    title_parts = prop.get("title", [])
                    title = "".join(t.get("plain_text", "") for t in title_parts)
                    break
            results.append({
                "id": item.get("id"),
                "title": title,
                "url": item.get("url", ""),
                "created_time": item.get("created_time", ""),
                "last_edited_time": item.get("last_edited_time", ""),
                "properties": props,
            })
        return json.dumps({
            "status": "success",
            "database_id": database_id,
            "count": len(results),
            "results": results,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


NOTION_TOOL_DEFS = [
    {"type": "function", "function": {"name": "notion_search_pages", "description": "Search for pages and databases in Notion by keyword.", "parameters": {"type": "object", "properties": {"query": {"type": "string", "description": "Search query string"}, "page_size": {"type": "integer", "description": "Maximum number of results to return (default 10)"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "notion_get_page", "description": "Retrieve a Notion page by its ID, including properties.", "parameters": {"type": "object", "properties": {"page_id": {"type": "string", "description": "The Notion page ID"}}, "required": ["page_id"]}}},
    {"type": "function", "function": {"name": "notion_create_page", "description": "Create a new page in a Notion database.", "parameters": {"type": "object", "properties": {"parent_id": {"type": "string", "description": "Parent database ID for the new page"}, "title": {"type": "string", "description": "Page title"}, "content": {"type": "string", "description": "Optional paragraph content for the page body"}}, "required": ["parent_id", "title"]}}},
    {"type": "function", "function": {"name": "notion_query_database", "description": "Query a Notion database with an optional filter.", "parameters": {"type": "object", "properties": {"database_id": {"type": "string", "description": "The Notion database ID to query"}, "filter_json": {"type": "string", "description": "Optional JSON string representing a Notion filter object"}}, "required": ["database_id"]}}},
]

_DISPATCH = {
    "notion_search_pages": lambda a: search_pages(a["query"], a.get("page_size", 10)),
    "notion_get_page": lambda a: get_page(a["page_id"]),
    "notion_create_page": lambda a: create_page(a["parent_id"], a["title"], a.get("content", "")),
    "notion_query_database": lambda a: query_database(a["database_id"], a.get("filter_json", "")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
