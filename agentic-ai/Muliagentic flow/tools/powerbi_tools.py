"""
Tool definitions for the Power BI Agent.
Connects via Microsoft Graph / Power BI REST API using MSAL.
Requires: POWERBI_CLIENT_ID, POWERBI_CLIENT_SECRET, POWERBI_TENANT_ID in .env
"""

import os
import json
import pandas as pd
from dotenv import load_dotenv
import data_store

load_dotenv()

_POWERBI_BASE = "https://api.powerbi.com/v1.0/myorg"


def _get_access_token() -> tuple:
    """Returns (token, error_str)."""
    try:
        import msal
    except ImportError:
        return None, "msal not installed. Run: pip install msal"

    client_id = os.getenv("POWERBI_CLIENT_ID", "")
    client_secret = os.getenv("POWERBI_CLIENT_SECRET", "")
    tenant_id = os.getenv("POWERBI_TENANT_ID", "")
    if not all([client_id, client_secret, tenant_id]):
        return None, (
            "Power BI credentials not configured. "
            "Set POWERBI_CLIENT_ID, POWERBI_CLIENT_SECRET, POWERBI_TENANT_ID in .env"
        )
    try:
        authority = f"https://login.microsoftonline.com/{tenant_id}"
        app = msal.ConfidentialClientApplication(client_id, authority=authority,
                                                  client_credential=client_secret)
        result = app.acquire_token_for_client(scopes=["https://analysis.windows.net/powerbi/api/.default"])
        if "access_token" in result:
            return result["access_token"], None
        return None, f"Token error: {result.get('error_description', result.get('error', 'Unknown'))}"
    except Exception as e:
        return None, f"Power BI auth failed: {e}"


def _api_get(path: str) -> dict:
    import requests
    token, err = _get_access_token()
    if err:
        return {"status": "error", "error": err}
    resp = requests.get(f"{_POWERBI_BASE}{path}",
                        headers={"Authorization": f"Bearer {token}"}, timeout=30)
    if resp.status_code != 200:
        return {"status": "error", "error": f"HTTP {resp.status_code}: {resp.text[:500]}"}
    return resp.json()


def _api_post(path: str, body: dict) -> dict:
    import requests
    token, err = _get_access_token()
    if err:
        return {"status": "error", "error": err}
    resp = requests.post(f"{_POWERBI_BASE}{path}",
                         headers={"Authorization": f"Bearer {token}",
                                  "Content-Type": "application/json"},
                         json=body, timeout=60)
    if resp.status_code not in (200, 202):
        return {"status": "error", "error": f"HTTP {resp.status_code}: {resp.text[:500]}"}
    try:
        return resp.json()
    except Exception:
        return {"status": "success", "message": f"HTTP {resp.status_code} OK"}


# ─── Tool functions ──────────────────────────────────────────────────

def powerbi_list_workspaces() -> str:
    data = _api_get("/groups")
    if "error" in data:
        return json.dumps(data)
    groups = data.get("value", [])
    result = [{"id": g["id"], "name": g["name"], "type": g.get("type", ""),
               "isOnDedicatedCapacity": g.get("isOnDedicatedCapacity", False)} for g in groups]
    return json.dumps({"status": "success", "workspaces": result, "count": len(result)})


def powerbi_list_datasets(workspace_id: str = "") -> str:
    path = f"/groups/{workspace_id}/datasets" if workspace_id else "/datasets"
    data = _api_get(path)
    if "error" in data:
        return json.dumps(data)
    datasets = data.get("value", [])
    result = [{"id": d["id"], "name": d["name"],
               "configuredBy": d.get("configuredBy", ""),
               "isRefreshable": d.get("isRefreshable", False)} for d in datasets]
    return json.dumps({"status": "success", "datasets": result, "count": len(result)})


def powerbi_list_reports(workspace_id: str = "") -> str:
    path = f"/groups/{workspace_id}/reports" if workspace_id else "/reports"
    data = _api_get(path)
    if "error" in data:
        return json.dumps(data)
    reports = data.get("value", [])
    result = [{"id": r["id"], "name": r["name"], "datasetId": r.get("datasetId", ""),
               "webUrl": r.get("webUrl", "")} for r in reports]
    return json.dumps({"status": "success", "reports": result, "count": len(result)})


def powerbi_run_dax_query(dataset_id: str, dax_query: str,
                           workspace_id: str = "") -> str:
    path = (f"/groups/{workspace_id}/datasets/{dataset_id}/executeQueries"
            if workspace_id else f"/datasets/{dataset_id}/executeQueries")
    body = {
        "queries": [{"query": dax_query}],
        "serializerSettings": {"includeNulls": True}
    }
    data = _api_post(path, body)
    if "error" in data:
        return json.dumps(data)
    tables = data.get("results", [{}])[0].get("tables", [])
    rows = tables[0].get("rows", []) if tables else []
    return json.dumps({"status": "success", "rows": rows[:200],
                       "total_rows": len(rows), "truncated": len(rows) > 200})


def powerbi_load_to_datastore(dataset_id: str, dax_query: str, dataset_name: str,
                                workspace_id: str = "") -> str:
    path = (f"/groups/{workspace_id}/datasets/{dataset_id}/executeQueries"
            if workspace_id else f"/datasets/{dataset_id}/executeQueries")
    body = {
        "queries": [{"query": dax_query}],
        "serializerSettings": {"includeNulls": True}
    }
    data = _api_post(path, body)
    if "error" in data:
        return json.dumps(data)
    tables = data.get("results", [{}])[0].get("tables", [])
    rows = tables[0].get("rows", []) if tables else []
    if not rows:
        return json.dumps({"status": "error", "error": "Query returned no rows."})
    df = pd.DataFrame(rows)
    # Clean column names: Power BI prefixes with [Table]
    df.columns = [c.split("]")[-1] if "]" in c else c for c in df.columns]
    data_store.store_dataset(dataset_name, df, source=f"powerbi:dax:{dataset_id}")
    return json.dumps({"status": "success", "dataset_name": dataset_name,
                       "rows": len(df), "columns": list(df.columns)})


def powerbi_refresh_dataset(dataset_id: str, workspace_id: str = "") -> str:
    import requests
    token, err = _get_access_token()
    if err:
        return json.dumps({"status": "error", "error": err})
    path = (f"/groups/{workspace_id}/datasets/{dataset_id}/refreshes"
            if workspace_id else f"/datasets/{dataset_id}/refreshes")
    resp = requests.post(f"{_POWERBI_BASE}{path}",
                         headers={"Authorization": f"Bearer {token}"},
                         json={"notifyOption": "NoNotification"}, timeout=30)
    if resp.status_code == 202:
        return json.dumps({"status": "success", "message": "Refresh triggered successfully."})
    return json.dumps({"status": "error", "error": f"HTTP {resp.status_code}: {resp.text[:500]}"})


# ─── OpenAI function definitions ────────────────────────────────────

POWERBI_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "powerbi_list_workspaces",
        "description": "List all Power BI workspaces the service principal has access to.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "powerbi_list_datasets",
        "description": "List datasets in a Power BI workspace.",
        "parameters": {"type": "object", "properties": {
            "workspace_id": {"type": "string", "description": "Workspace/group ID (optional)"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "powerbi_list_reports",
        "description": "List reports in a Power BI workspace.",
        "parameters": {"type": "object", "properties": {
            "workspace_id": {"type": "string", "description": "Workspace/group ID (optional)"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "powerbi_run_dax_query",
        "description": "Execute a DAX query against a Power BI dataset and return results.",
        "parameters": {"type": "object", "properties": {
            "dataset_id": {"type": "string"},
            "dax_query": {"type": "string", "description": "DAX query to execute"},
            "workspace_id": {"type": "string"}
        }, "required": ["dataset_id", "dax_query"]}}},
    {"type": "function", "function": {
        "name": "powerbi_load_to_datastore",
        "description": "Run a DAX query and load the results into local data store.",
        "parameters": {"type": "object", "properties": {
            "dataset_id": {"type": "string"},
            "dax_query": {"type": "string"},
            "dataset_name": {"type": "string"},
            "workspace_id": {"type": "string"}
        }, "required": ["dataset_id", "dax_query", "dataset_name"]}}},
    {"type": "function", "function": {
        "name": "powerbi_refresh_dataset",
        "description": "Trigger a refresh on a Power BI dataset.",
        "parameters": {"type": "object", "properties": {
            "dataset_id": {"type": "string"},
            "workspace_id": {"type": "string"}
        }, "required": ["dataset_id"]}}},
]

_DISPATCH = {
    "powerbi_list_workspaces": lambda a: powerbi_list_workspaces(),
    "powerbi_list_datasets": lambda a: powerbi_list_datasets(a.get("workspace_id", "")),
    "powerbi_list_reports": lambda a: powerbi_list_reports(a.get("workspace_id", "")),
    "powerbi_run_dax_query": lambda a: powerbi_run_dax_query(a["dataset_id"], a["dax_query"], a.get("workspace_id", "")),
    "powerbi_load_to_datastore": lambda a: powerbi_load_to_datastore(a["dataset_id"], a["dax_query"], a["dataset_name"], a.get("workspace_id", "")),
    "powerbi_refresh_dataset": lambda a: powerbi_refresh_dataset(a["dataset_id"], a.get("workspace_id", "")),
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
