"""
Tool definitions for the MySQL Agent.
Connects via mysql-connector-python.
Requires: MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE in .env
"""

import os
import json
from dotenv import load_dotenv
import data_store

load_dotenv()


def _get_connection():
    """Get MySQL connection from env vars. Returns (conn, error_str)."""
    try:
        import mysql.connector
    except ImportError:
        return None, "mysql-connector-python not installed. Run: pip install mysql-connector-python"

    host = os.getenv("MYSQL_HOST", "localhost")
    port = int(os.getenv("MYSQL_PORT", "3306"))
    user = os.getenv("MYSQL_USER", "")
    password = os.getenv("MYSQL_PASSWORD", "")
    database = os.getenv("MYSQL_DATABASE", "")
    if not all([user, database]):
        return None, (
            "MySQL credentials not configured. "
            "Set MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE in .env"
        )
    try:
        conn = mysql.connector.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            database=database,
            connection_timeout=10,
        )
        return conn, None
    except Exception as e:
        return None, f"MySQL connection failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def mysql_list_tables() -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cur.execute("SHOW TABLES")
        tables = [r[0] for r in cur.fetchall()]
        info = []
        for t in tables:
            cur.execute(f"SELECT COUNT(*) FROM `{t}`")
            count = cur.fetchone()[0]
            info.append({"name": t, "row_count": count})
        return json.dumps({"status": "success", "tables": info, "count": len(info),
                           "database": os.getenv("MYSQL_DATABASE", "")})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def mysql_describe_table(table_name: str) -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        cur.execute(f"DESCRIBE `{table_name}`")
        cols = [{"field": r[0], "type": r[1], "null": r[2], "key": r[3],
                 "default": r[4], "extra": r[5]} for r in cur.fetchall()]
        return json.dumps({"status": "success", "table": table_name, "columns": cols})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


def mysql_run_query(sql: str, limit: int = 1000) -> str:
    q = sql.strip().upper()
    allowed = ("SELECT", "WITH", "SHOW", "DESCRIBE", "EXPLAIN")
    if not any(q.startswith(a) for a in allowed):
        return json.dumps({"status": "error", "error": f"Only {'/'.join(allowed)} queries allowed."})
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        cur = conn.cursor()
        if "LIMIT" not in q and q.startswith("SELECT"):
            sql = f"{sql.rstrip().rstrip(';')} LIMIT {limit}"
        cur.execute(sql)
        columns = [d[0] for d in cur.description]
        rows = cur.fetchall()
        data = [dict(zip(columns, r)) for r in rows]

        # Try to load into data_store
        try:
            import pandas as pd
            if data:
                df = pd.DataFrame(data)
                data_store.store_dataset("mysql_query_result", df, source=f"mysql:{sql[:80]}")
        except Exception:
            pass

        return json.dumps({"status": "success", "columns": columns, "row_count": len(data),
                           "data": data[:50], "query": sql}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e), "query": sql})
    finally:
        conn.close()


def mysql_load_table(table_name: str, limit: int = 1000) -> str:
    conn, err = _get_connection()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        import pandas as pd
        sql = f"SELECT * FROM `{table_name}` LIMIT {limit}"
        df = pd.read_sql(sql, conn)
        ds_name = f"mysql_{table_name}"
        data_store.store_dataset(ds_name, df, source=f"mysql:{table_name}")
        return json.dumps({"status": "success", "dataset_name": ds_name,
                           "rows": len(df), "columns": list(df.columns),
                           "table": table_name})
    except ImportError:
        return json.dumps({"status": "error", "error": "pandas not installed. Run: pip install pandas"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        conn.close()


# ─── OpenAI function definitions ────────────────────────────────────

MYSQL_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "mysql_list_tables",
        "description": "List all tables in the configured MySQL database with row counts.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "mysql_describe_table",
        "description": "Describe columns and schema of a MySQL table.",
        "parameters": {"type": "object", "properties": {
            "table_name": {"type": "string", "description": "Table name to describe"}
        }, "required": ["table_name"]}}},
    {"type": "function", "function": {
        "name": "mysql_run_query",
        "description": "Run a read-only SQL query on MySQL (SELECT/WITH/SHOW/DESCRIBE/EXPLAIN).",
        "parameters": {"type": "object", "properties": {
            "sql": {"type": "string", "description": "SQL query to execute"},
            "limit": {"type": "integer", "description": "Max rows to return (default 1000)"}
        }, "required": ["sql"]}}},
    {"type": "function", "function": {
        "name": "mysql_load_table",
        "description": "Load a MySQL table into the local data store as a pandas DataFrame.",
        "parameters": {"type": "object", "properties": {
            "table_name": {"type": "string", "description": "Table name to load"},
            "limit": {"type": "integer", "description": "Max rows to load (default 1000)"}
        }, "required": ["table_name"]}}},
]

_DISPATCH = {
    "mysql_list_tables": lambda a: mysql_list_tables(),
    "mysql_describe_table": lambda a: mysql_describe_table(a["table_name"]),
    "mysql_run_query": lambda a: mysql_run_query(a["sql"], a.get("limit", 1000)),
    "mysql_load_table": lambda a: mysql_load_table(a["table_name"], a.get("limit", 1000)),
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
