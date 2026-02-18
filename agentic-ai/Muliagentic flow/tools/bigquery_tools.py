"""
Tool definitions for the BigQuery Agent.
Connects via google-cloud-bigquery.
Requires: GOOGLE_SERVICE_ACCOUNT_JSON, BIGQUERY_PROJECT in .env
"""

import os
import json
from dotenv import load_dotenv
import data_store

load_dotenv()


def _get_client():
    """Get BigQuery client from env vars. Returns (client, project, error_str)."""
    try:
        from google.cloud import bigquery
        from google.oauth2 import service_account
    except ImportError:
        return None, None, "google-cloud-bigquery not installed. Run: pip install google-cloud-bigquery"

    sa_json = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "")
    project = os.getenv("BIGQUERY_PROJECT", "")
    if not sa_json:
        return None, None, (
            "Google service account not configured. "
            "Set GOOGLE_SERVICE_ACCOUNT_JSON (path or inline JSON) in .env"
        )
    if not project:
        return None, None, "BIGQUERY_PROJECT not set in .env"

    try:
        # Support both file path and inline JSON
        if os.path.isfile(sa_json):
            credentials = service_account.Credentials.from_service_account_file(sa_json)
        else:
            sa_info = json.loads(sa_json)
            credentials = service_account.Credentials.from_service_account_info(sa_info)
        client = bigquery.Client(credentials=credentials, project=project)
        return client, project, None
    except Exception as e:
        return None, None, f"BigQuery client init failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def bigquery_list_datasets() -> str:
    client, project, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        datasets = list(client.list_datasets())
        info = [{"dataset_id": ds.dataset_id, "full_id": ds.full_dataset_id,
                 "project": ds.project} for ds in datasets]
        return json.dumps({"status": "success", "datasets": info,
                           "count": len(info), "project": project})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def bigquery_list_tables(dataset_id: str) -> str:
    client, project, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        tables = list(client.list_tables(dataset_id))
        info = [{"table_id": t.table_id, "full_id": t.full_table_id,
                 "type": t.table_type} for t in tables]
        return json.dumps({"status": "success", "dataset_id": dataset_id,
                           "tables": info, "count": len(info)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def bigquery_run_query(sql: str, max_results: int = 1000) -> str:
    q = sql.strip().upper()
    if not (q.startswith("SELECT") or q.startswith("WITH")):
        return json.dumps({"status": "error", "error": "Only SELECT / WITH queries allowed."})
    client, project, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import pandas as pd
        query_job = client.query(sql)
        df = query_job.to_dataframe()
        if len(df) > max_results:
            df = df.head(max_results)
        # Store in data_store automatically
        ds_name = "bigquery_query_result"
        data_store.store_dataset(ds_name, df, source=f"bigquery:{sql[:80]}")

        preview = df.head(50).to_dict(orient="records")
        return json.dumps({"status": "success", "columns": list(df.columns),
                           "row_count": len(df), "data": preview,
                           "dataset_name": ds_name, "query": sql}, default=str)
    except ImportError:
        # Fallback without pandas
        try:
            query_job = client.query(sql)
            rows = list(query_job.result(max_results=max_results))
            if rows:
                columns = list(rows[0].keys())
                data = [dict(r) for r in rows]
            else:
                columns, data = [], []
            return json.dumps({"status": "success", "columns": columns,
                               "row_count": len(data), "data": data[:50],
                               "query": sql}, default=str)
        except Exception as e2:
            return json.dumps({"status": "error", "error": str(e2), "query": sql})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e), "query": sql})


def bigquery_load_table_to_datastore(dataset_id: str, table_id: str) -> str:
    client, project, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import pandas as pd
        table_ref = f"{project}.{dataset_id}.{table_id}"
        df = client.list_rows(table_ref).to_dataframe()
        ds_name = f"bigquery_{dataset_id}_{table_id}"
        data_store.store_dataset(ds_name, df, source=f"bigquery:{table_ref}")
        return json.dumps({"status": "success", "dataset_name": ds_name,
                           "rows": len(df), "columns": list(df.columns),
                           "table": table_ref})
    except ImportError:
        return json.dumps({"status": "error", "error": "pandas not installed. Run: pip install pandas"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

BIGQUERY_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "bigquery_list_datasets",
        "description": "List all datasets in the configured BigQuery project.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "bigquery_list_tables",
        "description": "List all tables in a BigQuery dataset.",
        "parameters": {"type": "object", "properties": {
            "dataset_id": {"type": "string", "description": "BigQuery dataset ID"}
        }, "required": ["dataset_id"]}}},
    {"type": "function", "function": {
        "name": "bigquery_run_query",
        "description": "Run a read-only SQL query (SELECT/WITH) on BigQuery and load results into data store.",
        "parameters": {"type": "object", "properties": {
            "sql": {"type": "string", "description": "SQL query to execute"},
            "max_results": {"type": "integer", "description": "Max rows to return (default 1000)"}
        }, "required": ["sql"]}}},
    {"type": "function", "function": {
        "name": "bigquery_load_table_to_datastore",
        "description": "Load an entire BigQuery table into the local data store as a pandas DataFrame.",
        "parameters": {"type": "object", "properties": {
            "dataset_id": {"type": "string", "description": "BigQuery dataset ID"},
            "table_id": {"type": "string", "description": "BigQuery table ID"}
        }, "required": ["dataset_id", "table_id"]}}},
]

_DISPATCH = {
    "bigquery_list_datasets": lambda a: bigquery_list_datasets(),
    "bigquery_list_tables": lambda a: bigquery_list_tables(a["dataset_id"]),
    "bigquery_run_query": lambda a: bigquery_run_query(a["sql"], a.get("max_results", 1000)),
    "bigquery_load_table_to_datastore": lambda a: bigquery_load_table_to_datastore(a["dataset_id"], a["table_id"]),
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
