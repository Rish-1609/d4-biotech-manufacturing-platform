"""
Tool definitions for the Snowflake Agent.
Connects to Snowflake via snowflake-connector-python.
Requires: SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PASSWORD in .env
"""

import os
import json
import pandas as pd
from dotenv import load_dotenv
import data_store

load_dotenv()


def _get_connection():
    """Get Snowflake connection from env vars. Returns (conn, error_str)."""
    try:
        import snowflake.connector
    except ImportError:
        return None, "snowflake-connector-python not installed. Run: pip install snowflake-connector-python"

    account = os.getenv("SNOWFLAKE_ACCOUNT", "")
    user = os.getenv("SNOWFLAKE_USER", "")
    password = os.getenv("SNOWFLAKE_PASSWORD", "")
    if not all([account, user, password]):
        return None, (
            "Snowflake credentials not configured. Set SNOWFLAKE_ACCOUNT, "
            "SNOWFLAKE_USER, SNOWFLAKE_PASSWORD in .env"
        )
    try:
        conn = snowflake.connector.connect(
            account=account,
            user=user,
            password=password,
            warehouse=os.getenv("SNOWFLAKE_WAREHOUSE", "COMPUTE_WH"),
            database=os.getenv("SNOWFLAKE_DATABASE", ""),
            schema=os.getenv("SNOWFLAKE_SCHEMA", "PUBLIC"),
            role=os.getenv("SNOWFLAKE_ROLE", ""),
        )
        return conn, None
    except Exception as e:
        return None, f"Snowflake connection failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def snowflake_list_databases() -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cur.execute("SHOW DATABASES")
        dbs = [{"name": r[1], "origin": r[4], "owner": r[5]} for r in cur.fetchall()]
        return json.dumps({"status": "success", "databases": dbs, "count": len(dbs)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def snowflake_list_tables(database: str = "", schema: str = "PUBLIC") -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        db = database or os.getenv("SNOWFLAKE_DATABASE", "")
        cur.execute(f"SHOW TABLES IN {db}.{schema}")
        tables = [{"name": r[1], "database": r[3], "schema": r[4], "rows": r[6]} for r in cur.fetchall()]
        return json.dumps({"status": "success", "tables": tables, "count": len(tables)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def snowflake_describe_table(table_name: str, database: str = "", schema: str = "PUBLIC") -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        db = database or os.getenv("SNOWFLAKE_DATABASE", "")
        cur.execute(f"DESCRIBE TABLE {db}.{schema}.{table_name}")
        cols = [{"name": r[0], "type": r[1], "nullable": r[3]} for r in cur.fetchall()]
        return json.dumps({"status": "success", "table": table_name, "columns": cols})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def snowflake_run_query(query: str, limit: int = 100) -> str:
    q = query.strip().upper()
    if not (q.startswith("SELECT") or q.startswith("WITH") or q.startswith("SHOW")):
        return json.dumps({"status": "error", "error": "Only SELECT / WITH / SHOW queries allowed."})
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


def snowflake_load_to_datastore(query: str, dataset_name: str) -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        df = pd.read_sql(query, conn)
        data_store.store_dataset(dataset_name, df, source=f"snowflake:{query[:80]}")
        return json.dumps({"status": "success", "dataset_name": dataset_name,
                           "rows": len(df), "columns": list(df.columns)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def snowflake_write_dataframe(dataset_name: str, table_name: str,
                              database: str = "", schema: str = "PUBLIC", mode: str = "replace") -> str:
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"status": "error", "error": f"Dataset '{dataset_name}' not found in data store."})
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from snowflake.connector.pandas_tools import write_pandas
        db = database or os.getenv("SNOWFLAKE_DATABASE", "")
        cur = conn.cursor()
        cur.execute(f"USE DATABASE {db}")
        cur.execute(f"USE SCHEMA {schema}")
        if mode == "replace":
            cur.execute(f"DROP TABLE IF EXISTS {table_name}")
        success, num_chunks, num_rows, _ = write_pandas(conn, df, table_name.upper(), auto_create_table=True)
        return json.dumps({"status": "success", "rows_written": num_rows,
                           "table": f"{db}.{schema}.{table_name}", "mode": mode})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


# ─── OpenAI function definitions ────────────────────────────────────

SNOWFLAKE_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "snowflake_list_databases",
        "description": "List all accessible Snowflake databases.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "snowflake_list_tables",
        "description": "List tables in a Snowflake database.schema.",
        "parameters": {"type": "object", "properties": {
            "database": {"type": "string", "description": "Database name (optional, uses default)"},
            "schema": {"type": "string", "description": "Schema, default PUBLIC"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "snowflake_describe_table",
        "description": "Describe columns of a Snowflake table.",
        "parameters": {"type": "object", "properties": {
            "table_name": {"type": "string", "description": "Table name"},
            "database": {"type": "string"}, "schema": {"type": "string"}
        }, "required": ["table_name"]}}},
    {"type": "function", "function": {
        "name": "snowflake_run_query",
        "description": "Run a read-only SQL query (SELECT/WITH/SHOW) on Snowflake.",
        "parameters": {"type": "object", "properties": {
            "query": {"type": "string", "description": "SQL query"},
            "limit": {"type": "integer", "description": "Max rows (default 100)"}
        }, "required": ["query"]}}},
    {"type": "function", "function": {
        "name": "snowflake_load_to_datastore",
        "description": "Run a Snowflake query and load results into the local data store.",
        "parameters": {"type": "object", "properties": {
            "query": {"type": "string"}, "dataset_name": {"type": "string"}
        }, "required": ["query", "dataset_name"]}}},
    {"type": "function", "function": {
        "name": "snowflake_write_dataframe",
        "description": "Write a local dataset to a Snowflake table.",
        "parameters": {"type": "object", "properties": {
            "dataset_name": {"type": "string"}, "table_name": {"type": "string"},
            "database": {"type": "string"}, "schema": {"type": "string"},
            "mode": {"type": "string", "enum": ["replace", "append"]}
        }, "required": ["dataset_name", "table_name"]}}},
]

_DISPATCH = {
    "snowflake_list_databases": lambda a: snowflake_list_databases(),
    "snowflake_list_tables": lambda a: snowflake_list_tables(a.get("database", ""), a.get("schema", "PUBLIC")),
    "snowflake_describe_table": lambda a: snowflake_describe_table(a["table_name"], a.get("database", ""), a.get("schema", "PUBLIC")),
    "snowflake_run_query": lambda a: snowflake_run_query(a["query"], a.get("limit", 100)),
    "snowflake_load_to_datastore": lambda a: snowflake_load_to_datastore(a["query"], a["dataset_name"]),
    "snowflake_write_dataframe": lambda a: snowflake_write_dataframe(a["dataset_name"], a["table_name"], a.get("database", ""), a.get("schema", "PUBLIC"), a.get("mode", "replace")),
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
