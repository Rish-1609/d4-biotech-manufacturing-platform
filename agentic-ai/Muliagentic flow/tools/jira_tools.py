"""
Tool definitions for the Jira Agent.
Connects via Jira REST API v3 with basic auth.
Requires: JIRA_URL, JIRA_EMAIL, JIRA_API_TOKEN in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_session():
    """Build a requests session with Jira basic auth. Returns (session, base_url, error_str)."""
    try:
        import requests
    except ImportError:
        return None, None, "requests not installed. Run: pip install requests"

    url = os.getenv("JIRA_URL", "")
    email = os.getenv("JIRA_EMAIL", "")
    token = os.getenv("JIRA_API_TOKEN", "")
    if not url:
        return None, None, "JIRA_URL not configured. Set JIRA_URL in .env (e.g. https://yoursite.atlassian.net)"
    if not email or not token:
        return None, None, "JIRA_EMAIL and JIRA_API_TOKEN must be set in .env"

    base_url = url.rstrip("/")
    session = requests.Session()
    session.auth = (email, token)
    session.headers.update({
        "Accept": "application/json",
        "Content-Type": "application/json",
    })
    return session, base_url, None


# ─── Tool functions ──────────────────────────────────────────────────

def jira_search_issues(jql: str, max_results: int = 20) -> str:
    session, base_url, err = _get_session()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        resp = session.get(
            f"{base_url}/rest/api/3/search",
            params={"jql": jql, "maxResults": max_results, "fields": "summary,status,assignee,priority,issuetype,created,updated"},
        )
        resp.raise_for_status()
        data = resp.json()
        issues = []
        for iss in data.get("issues", []):
            fields = iss.get("fields", {})
            issues.append({
                "key": iss["key"],
                "summary": fields.get("summary", ""),
                "status": (fields.get("status") or {}).get("name", ""),
                "priority": (fields.get("priority") or {}).get("name", ""),
                "issue_type": (fields.get("issuetype") or {}).get("name", ""),
                "assignee": (fields.get("assignee") or {}).get("displayName", "Unassigned"),
                "created": fields.get("created", ""),
                "updated": fields.get("updated", ""),
            })
        return json.dumps({"status": "success", "total": data.get("total", 0),
                           "count": len(issues), "issues": issues})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def jira_get_issue(issue_key: str) -> str:
    session, base_url, err = _get_session()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        resp = session.get(f"{base_url}/rest/api/3/issue/{issue_key}")
        resp.raise_for_status()
        iss = resp.json()
        fields = iss.get("fields", {})
        result = {
            "key": iss["key"],
            "summary": fields.get("summary", ""),
            "description": _extract_text(fields.get("description")),
            "status": (fields.get("status") or {}).get("name", ""),
            "priority": (fields.get("priority") or {}).get("name", ""),
            "issue_type": (fields.get("issuetype") or {}).get("name", ""),
            "assignee": (fields.get("assignee") or {}).get("displayName", "Unassigned"),
            "reporter": (fields.get("reporter") or {}).get("displayName", ""),
            "created": fields.get("created", ""),
            "updated": fields.get("updated", ""),
            "labels": fields.get("labels", []),
            "components": [c.get("name", "") for c in (fields.get("components") or [])],
        }
        return json.dumps({"status": "success", "issue": result})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def _extract_text(adf_node) -> str:
    """Extract plain text from Atlassian Document Format (ADF) content."""
    if adf_node is None:
        return ""
    if isinstance(adf_node, str):
        return adf_node
    texts = []
    if isinstance(adf_node, dict):
        if adf_node.get("type") == "text":
            texts.append(adf_node.get("text", ""))
        for child in adf_node.get("content", []):
            texts.append(_extract_text(child))
    return " ".join(texts).strip()


def jira_create_issue(project_key: str, summary: str, description: str = "",
                      issue_type: str = "Task", priority: str = "Medium",
                      assignee: str = "") -> str:
    session, base_url, err = _get_session()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        payload = {
            "fields": {
                "project": {"key": project_key},
                "summary": summary,
                "issuetype": {"name": issue_type},
                "priority": {"name": priority},
            }
        }
        if description:
            payload["fields"]["description"] = {
                "type": "doc", "version": 1,
                "content": [{"type": "paragraph", "content": [{"type": "text", "text": description}]}]
            }
        if assignee:
            payload["fields"]["assignee"] = {"accountId": assignee}

        resp = session.post(f"{base_url}/rest/api/3/issue", json=payload)
        resp.raise_for_status()
        data = resp.json()
        return json.dumps({"status": "success", "key": data.get("key", ""),
                           "id": data.get("id", ""), "self": data.get("self", "")})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def jira_update_issue(issue_key: str, fields_json: str) -> str:
    session, base_url, err = _get_session()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        fields = json.loads(fields_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid fields JSON: {e}"})
    try:
        resp = session.put(f"{base_url}/rest/api/3/issue/{issue_key}",
                           json={"fields": fields})
        resp.raise_for_status()
        return json.dumps({"status": "success", "issue_key": issue_key,
                           "message": f"Issue {issue_key} updated successfully"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def jira_list_projects() -> str:
    session, base_url, err = _get_session()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        resp = session.get(f"{base_url}/rest/api/3/project", params={"maxResults": 50})
        resp.raise_for_status()
        projects = []
        for p in resp.json():
            projects.append({
                "key": p.get("key", ""),
                "name": p.get("name", ""),
                "id": p.get("id", ""),
                "style": p.get("style", ""),
            })
        return json.dumps({"status": "success", "projects": projects,
                           "count": len(projects)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

JIRA_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "jira_search_issues",
        "description": "Search Jira issues using JQL (Jira Query Language).",
        "parameters": {"type": "object", "properties": {
            "jql": {"type": "string", "description": "JQL query string (e.g. 'project = PROJ AND status = Open')"},
            "max_results": {"type": "integer", "description": "Max issues to return (default 20)"}
        }, "required": ["jql"]}}},
    {"type": "function", "function": {
        "name": "jira_get_issue",
        "description": "Get full details of a single Jira issue by its key.",
        "parameters": {"type": "object", "properties": {
            "issue_key": {"type": "string", "description": "Issue key (e.g. PROJ-123)"}
        }, "required": ["issue_key"]}}},
    {"type": "function", "function": {
        "name": "jira_create_issue",
        "description": "Create a new Jira issue in the specified project.",
        "parameters": {"type": "object", "properties": {
            "project_key": {"type": "string", "description": "Project key (e.g. PROJ)"},
            "summary": {"type": "string", "description": "Issue summary / title"},
            "description": {"type": "string", "description": "Issue description (optional)"},
            "issue_type": {"type": "string", "description": "Issue type (default: Task)"},
            "priority": {"type": "string", "description": "Priority name (default: Medium)"},
            "assignee": {"type": "string", "description": "Assignee account ID (optional)"}
        }, "required": ["project_key", "summary"]}}},
    {"type": "function", "function": {
        "name": "jira_update_issue",
        "description": "Update fields on an existing Jira issue.",
        "parameters": {"type": "object", "properties": {
            "issue_key": {"type": "string", "description": "Issue key (e.g. PROJ-123)"},
            "fields_json": {"type": "string", "description": "JSON string of fields to update (e.g. '{\"summary\": \"New title\"}')"}
        }, "required": ["issue_key", "fields_json"]}}},
    {"type": "function", "function": {
        "name": "jira_list_projects",
        "description": "List all Jira projects accessible with the configured credentials.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
]

_DISPATCH = {
    "jira_search_issues": lambda a: jira_search_issues(a["jql"], a.get("max_results", 20)),
    "jira_get_issue": lambda a: jira_get_issue(a["issue_key"]),
    "jira_create_issue": lambda a: jira_create_issue(a["project_key"], a["summary"], a.get("description", ""), a.get("issue_type", "Task"), a.get("priority", "Medium"), a.get("assignee", "")),
    "jira_update_issue": lambda a: jira_update_issue(a["issue_key"], a["fields_json"]),
    "jira_list_projects": lambda a: jira_list_projects(),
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
