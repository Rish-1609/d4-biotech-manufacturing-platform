"""
Tool definitions for the Tableau Agent.
Connects via tableauserverclient REST API.
Requires: TABLEAU_SERVER, TABLEAU_TOKEN_NAME, TABLEAU_TOKEN_VALUE in .env
"""

import os
import io
import json
import pandas as pd
from dotenv import load_dotenv
import data_store

load_dotenv()


def _get_server():
    """Returns (server, error_str). Signs in automatically."""
    try:
        import tableauserverclient as TSC
    except ImportError:
        return None, "tableauserverclient not installed. Run: pip install tableauserverclient"

    url = os.getenv("TABLEAU_SERVER", "")
    token_name = os.getenv("TABLEAU_TOKEN_NAME", "")
    token_value = os.getenv("TABLEAU_TOKEN_VALUE", "")
    site_id = os.getenv("TABLEAU_SITE", "")
    if not all([url, token_name, token_value]):
        return None, (
            "Tableau credentials not configured. "
            "Set TABLEAU_SERVER, TABLEAU_TOKEN_NAME, TABLEAU_TOKEN_VALUE in .env"
        )
    try:
        auth = TSC.PersonalAccessTokenAuth(token_name, token_value, site_id=site_id)
        server = TSC.Server(url, use_server_version=True)
        server.auth.sign_in(auth)
        return server, None
    except Exception as e:
        return None, f"Tableau connection failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def tableau_list_workbooks() -> str:
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        wbs, _ = server.workbooks.get()
        result = [{"id": w.id, "name": w.name, "project": w.project_name,
                    "updated_at": str(w.updated_at)} for w in wbs]
        return json.dumps({"status": "success", "workbooks": result, "count": len(result)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


def tableau_list_datasources() -> str:
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        dss, _ = server.datasources.get()
        result = [{"id": d.id, "name": d.name, "project": d.project_name,
                    "type": d.datasource_type, "updated_at": str(d.updated_at)} for d in dss]
        return json.dumps({"status": "success", "datasources": result, "count": len(result)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


def tableau_list_views(workbook_name: str = "") -> str:
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        views, _ = server.views.get()
        result = [{"id": v.id, "name": v.name, "workbook_id": v.workbook_id,
                    "content_url": v.content_url} for v in views]
        if workbook_name:
            wbs, _ = server.workbooks.get()
            wb_ids = {w.id for w in wbs if workbook_name.lower() in w.name.lower()}
            result = [v for v in result if v["workbook_id"] in wb_ids]
        return json.dumps({"status": "success", "views": result, "count": len(result)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


def tableau_download_view_data(view_id: str, dataset_name: str = "") -> str:
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        view = server.views.get_by_id(view_id)
        server.views.populate_csv(view)
        csv_bytes = b"".join(view.csv)
        df = pd.read_csv(io.BytesIO(csv_bytes))
        name = dataset_name or f"tableau_{view.name.replace(' ', '_').lower()}"
        data_store.store_dataset(name, df, source=f"tableau:view:{view.name}")
        return json.dumps({"status": "success", "dataset_name": name,
                           "rows": len(df), "columns": list(df.columns)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


def tableau_download_view_image(view_id: str, filename: str = "tableau_view.png") -> str:
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import tableauserverclient as TSC
        view = server.views.get_by_id(view_id)
        opts = TSC.ImageRequestOptions(imageresolution=TSC.ImageRequestOptions.Resolution.High)
        server.views.populate_image(view, opts)
        os.makedirs("outputs", exist_ok=True)
        path = os.path.join("outputs", filename)
        with open(path, "wb") as f:
            f.write(view.png)
        return json.dumps({"status": "success", "image_path": path,
                           "web_path": f"/outputs/{filename}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


def tableau_publish_datasource(dataset_name: str, datasource_name: str,
                                project_name: str = "Default") -> str:
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"status": "error", "error": f"Dataset '{dataset_name}' not found."})
    server, err = _get_server()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import tableauserverclient as TSC
        os.makedirs("outputs", exist_ok=True)
        csv_path = os.path.join("outputs", f"{datasource_name}.csv")
        df.to_csv(csv_path, index=False)
        projects, _ = server.projects.get()
        project = next((p for p in projects if p.name.lower() == project_name.lower()), None)
        if not project:
            return json.dumps({"status": "error", "error": f"Project '{project_name}' not found."})
        ds_item = TSC.DatasourceItem(project.id, name=datasource_name)
        ds_item = server.datasources.publish(ds_item, csv_path, TSC.Server.PublishMode.Overwrite)
        return json.dumps({"status": "success", "datasource_id": ds_item.id,
                           "message": f"Published '{datasource_name}' to project '{project_name}'"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        server.auth.sign_out()


# ─── OpenAI function definitions ────────────────────────────────────

TABLEAU_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "tableau_list_workbooks",
        "description": "List all workbooks on Tableau Server/Online.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "tableau_list_datasources",
        "description": "List all published data sources on Tableau.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "tableau_list_views",
        "description": "List all views; optionally filter by workbook name.",
        "parameters": {"type": "object", "properties": {
            "workbook_name": {"type": "string", "description": "Filter by workbook name (optional)"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "tableau_download_view_data",
        "description": "Download data from a Tableau view into local data store.",
        "parameters": {"type": "object", "properties": {
            "view_id": {"type": "string"}, "dataset_name": {"type": "string"}
        }, "required": ["view_id"]}}},
    {"type": "function", "function": {
        "name": "tableau_download_view_image",
        "description": "Download a Tableau view as a PNG image.",
        "parameters": {"type": "object", "properties": {
            "view_id": {"type": "string"}, "filename": {"type": "string"}
        }, "required": ["view_id"]}}},
    {"type": "function", "function": {
        "name": "tableau_publish_datasource",
        "description": "Publish a local dataset as a Tableau data source.",
        "parameters": {"type": "object", "properties": {
            "dataset_name": {"type": "string"}, "datasource_name": {"type": "string"},
            "project_name": {"type": "string", "description": "Tableau project (default: Default)"}
        }, "required": ["dataset_name", "datasource_name"]}}},
]

_DISPATCH = {
    "tableau_list_workbooks": lambda a: tableau_list_workbooks(),
    "tableau_list_datasources": lambda a: tableau_list_datasources(),
    "tableau_list_views": lambda a: tableau_list_views(a.get("workbook_name", "")),
    "tableau_download_view_data": lambda a: tableau_download_view_data(a["view_id"], a.get("dataset_name", "")),
    "tableau_download_view_image": lambda a: tableau_download_view_image(a["view_id"], a.get("filename", "tableau_view.png")),
    "tableau_publish_datasource": lambda a: tableau_publish_datasource(a["dataset_name"], a["datasource_name"], a.get("project_name", "Default")),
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
