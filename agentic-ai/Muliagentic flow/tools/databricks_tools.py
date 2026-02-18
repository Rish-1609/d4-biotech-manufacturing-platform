"""
Tool definitions for the Databricks Agent.
Connects via databricks-sql-connector.
Requires: DATABRICKS_HOST, DATABRICKS_TOKEN, DATABRICKS_HTTP_PATH in .env
"""

import os
import json
import pandas as pd
from dotenv import load_dotenv
import data_store

load_dotenv()


def _get_connection():
    try:
        from databricks import sql
    except ImportError:
        return None, "databricks-sql-connector not installed. Run: pip install databricks-sql-connector"

    host = os.getenv("DATABRICKS_HOST", "")
    token = os.getenv("DATABRICKS_TOKEN", "")
    http_path = os.getenv("DATABRICKS_HTTP_PATH", "")
    if not all([host, token, http_path]):
        return None, (
            "Databricks credentials not configured. "
            "Set DATABRICKS_HOST, DATABRICKS_TOKEN, DATABRICKS_HTTP_PATH in .env"
        )
    try:
        conn = sql.connect(
            server_hostname=host.replace("https://", "").replace("http://", ""),
            http_path=http_path,
            access_token=token,
        )
        return conn, None
    except Exception as e:
        return None, f"Databricks connection failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def databricks_list_catalogs() -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cur.execute("SHOW CATALOGS")
        catalogs = [r[0] for r in cur.fetchall()]
        return json.dumps({"status": "success", "catalogs": catalogs, "count": len(catalogs)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def databricks_list_schemas(catalog: str = "") -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cat = catalog or os.getenv("DATABRICKS_CATALOG", "main")
        cur.execute(f"SHOW SCHEMAS IN {cat}")
        schemas = [r[0] for r in cur.fetchall()]
        return json.dumps({"status": "success", "catalog": cat, "schemas": schemas, "count": len(schemas)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def databricks_list_tables(catalog: str = "", schema: str = "") -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cat = catalog or os.getenv("DATABRICKS_CATALOG", "main")
        sch = schema or os.getenv("DATABRICKS_SCHEMA", "default")
        cur.execute(f"SHOW TABLES IN {cat}.{sch}")
        tables = [{"database": r[0], "table": r[1]} for r in cur.fetchall()]
        return json.dumps({"status": "success", "tables": tables, "count": len(tables)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def databricks_describe_table(table_name: str, catalog: str = "", schema: str = "") -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cat = catalog or os.getenv("DATABRICKS_CATALOG", "main")
        sch = schema or os.getenv("DATABRICKS_SCHEMA", "default")
        cur.execute(f"DESCRIBE TABLE {cat}.{sch}.{table_name}")
        cols = [{"name": r[0], "type": r[1], "comment": r[2] if len(r) > 2 else ""} for r in cur.fetchall()]
        return json.dumps({"status": "success", "table": f"{cat}.{sch}.{table_name}", "columns": cols})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def databricks_run_query(query: str, limit: int = 100) -> str:
    q = query.strip().upper()
    allowed = ("SELECT", "WITH", "SHOW", "DESCRIBE")
    if not any(q.startswith(a) for a in allowed):
        return json.dumps({"status": "error", "error": f"Only {'/'.join(allowed)} queries allowed."})
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        if "LIMIT" not in q and q.startswith("SELECT"):
            query = f"{query.rstrip().rstrip(';')} LIMIT {limit}"
        cur.execute(query)
        columns = [d[0] for d in cur.description]
        rows = cur.fetchall()
        data = [dict(zip(columns, r)) for r in rows]
        return json.dumps({"status": "success", "columns": columns, "row_count": len(data),
                           "data": data[:50], "query": query}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e), "query": query})
    finally:
        conn.close()


def databricks_load_to_datastore(query: str, dataset_name: str) -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        df = pd.read_sql(query, conn)
        data_store.store_dataset(dataset_name, df, source=f"databricks:{query[:80]}")
        return json.dumps({"status": "success", "dataset_name": dataset_name,
                           "rows": len(df), "columns": list(df.columns)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


# ─── OpenAI function definitions ────────────────────────────────────

DATABRICKS_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "databricks_list_catalogs",
        "description": "List all Unity Catalog catalogs in Databricks.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "databricks_list_schemas",
        "description": "List schemas in a Databricks catalog.",
        "parameters": {"type": "object", "properties": {
            "catalog": {"type": "string", "description": "Catalog name (optional)"}}, "required": []}}},
    {"type": "function", "function": {
        "name": "databricks_list_tables",
        "description": "List tables in a Databricks catalog.schema.",
        "parameters": {"type": "object", "properties": {
            "catalog": {"type": "string"}, "schema": {"type": "string"}}, "required": []}}},
    {"type": "function", "function": {
        "name": "databricks_describe_table",
        "description": "Describe columns of a Databricks table.",
        "parameters": {"type": "object", "properties": {
            "table_name": {"type": "string"}, "catalog": {"type": "string"}, "schema": {"type": "string"}
        }, "required": ["table_name"]}}},
    {"type": "function", "function": {
        "name": "databricks_run_query",
        "description": "Run a read-only SQL query on Databricks (SELECT/WITH/SHOW/DESCRIBE).",
        "parameters": {"type": "object", "properties": {
            "query": {"type": "string"}, "limit": {"type": "integer"}}, "required": ["query"]}}},
    {"type": "function", "function": {
        "name": "databricks_load_to_datastore",
        "description": "Run a Databricks query and load results into local data store.",
        "parameters": {"type": "object", "properties": {
            "query": {"type": "string"}, "dataset_name": {"type": "string"}
        }, "required": ["query", "dataset_name"]}}},
]

_DISPATCH = {
    "databricks_list_catalogs": lambda a: databricks_list_catalogs(),
    "databricks_list_schemas": lambda a: databricks_list_schemas(a.get("catalog", "")),
    "databricks_list_tables": lambda a: databricks_list_tables(a.get("catalog", ""), a.get("schema", "")),
    "databricks_describe_table": lambda a: databricks_describe_table(a["table_name"], a.get("catalog", ""), a.get("schema", "")),
    "databricks_run_query": lambda a: databricks_run_query(a["query"], a.get("limit", 100)),
    "databricks_load_to_datastore": lambda a: databricks_load_to_datastore(a["query"], a["dataset_name"]),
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
