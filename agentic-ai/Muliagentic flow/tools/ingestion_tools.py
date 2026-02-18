"""
Tool definitions for the Data Ingestion agent.
Reads files in various formats and stores them in the shared data store.
"""

import os
import json
import pandas as pd
import data_store

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
SAMPLE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "sample_data")


def _resolve_path(file_path: str) -> str:
    """Resolve file path, checking uploads/ and sample_data/ directories."""
    if os.path.isabs(file_path) and os.path.exists(file_path):
        return file_path
    # Check uploads dir
    up = os.path.join(UPLOAD_DIR, file_path)
    if os.path.exists(up):
        return up
    # Check sample_data dir
    sp = os.path.join(SAMPLE_DIR, file_path)
    if os.path.exists(sp):
        return sp
    # Check relative from project root
    root = os.path.dirname(os.path.dirname(__file__))
    rp = os.path.join(root, file_path)
    if os.path.exists(rp):
        return rp
    return file_path  # Return as-is, will fail with clear error


def read_csv_file(file_path: str, dataset_name: str = "") -> str:
    """Read a CSV file and store it as a dataset. Returns summary of ingested data."""
    try:
        resolved = _resolve_path(file_path)
        df = pd.read_csv(resolved)
        name = dataset_name or os.path.splitext(os.path.basename(file_path))[0]
        data_store.store_dataset(name, df, source=f"csv:{file_path}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_excel_file(file_path: str, sheet_name: str = "", dataset_name: str = "") -> str:
    """Read an Excel file and store it as a dataset. Returns summary of ingested data."""
    try:
        resolved = _resolve_path(file_path)
        kwargs = {}
        if sheet_name:
            kwargs["sheet_name"] = sheet_name
        df = pd.read_excel(resolved, **kwargs)
        name = dataset_name or os.path.splitext(os.path.basename(file_path))[0]
        data_store.store_dataset(name, df, source=f"excel:{file_path}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_json_file(file_path: str, dataset_name: str = "") -> str:
    """Read a JSON file and store it as a dataset. Returns summary of ingested data."""
    try:
        resolved = _resolve_path(file_path)
        df = pd.read_json(resolved)
        name = dataset_name or os.path.splitext(os.path.basename(file_path))[0]
        data_store.store_dataset(name, df, source=f"json:{file_path}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_parquet_file(file_path: str, dataset_name: str = "") -> str:
    """Read a Parquet file and store it as a dataset. Returns summary of ingested data."""
    try:
        resolved = _resolve_path(file_path)
        df = pd.read_parquet(resolved)
        name = dataset_name or os.path.splitext(os.path.basename(file_path))[0]
        data_store.store_dataset(name, df, source=f"parquet:{file_path}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_word_file(file_path: str, dataset_name: str = "") -> str:
    """Read tables from a Word (.docx) file and store as a dataset. Returns summary."""
    try:
        from docx import Document
        resolved = _resolve_path(file_path)
        doc = Document(resolved)
        all_rows = []
        for table in doc.tables:
            headers = [cell.text.strip() for cell in table.rows[0].cells]
            for row in table.rows[1:]:
                vals = [cell.text.strip() for cell in row.cells]
                all_rows.append(dict(zip(headers, vals)))
        if not all_rows:
            # Fall back to paragraphs as single-column data
            paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
            df = pd.DataFrame({"content": paragraphs})
        else:
            df = pd.DataFrame(all_rows)
        name = dataset_name or os.path.splitext(os.path.basename(file_path))[0]
        data_store.store_dataset(name, df, source=f"word:{file_path}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_sqlite_table(db_path: str, table_name: str, dataset_name: str = "") -> str:
    """Read a table from a SQLite database and store as a dataset. Simulates Snowflake/Databricks."""
    try:
        import sqlite3
        resolved = _resolve_path(db_path)
        conn = sqlite3.connect(resolved)
        df = pd.read_sql_query(f"SELECT * FROM [{table_name}]", conn)
        conn.close()
        name = dataset_name or table_name
        data_store.store_dataset(name, df, source=f"sqlite:{db_path}:{table_name}")
        return json.dumps({
            "status": "success",
            "dataset_name": name,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "sample": df.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_available_files() -> str:
    """List all files available in sample_data/ and uploads/ directories."""
    files = []
    for directory, label in [(SAMPLE_DIR, "sample_data"), (UPLOAD_DIR, "uploads")]:
        if os.path.exists(directory):
            for f in os.listdir(directory):
                fpath = os.path.join(directory, f)
                if os.path.isfile(fpath):
                    size_kb = round(os.path.getsize(fpath) / 1024, 1)
                    files.append({"file": f, "location": label, "size_kb": size_kb})
    return json.dumps({"files": files})


def list_loaded_datasets() -> str:
    """List all datasets currently loaded in the data store."""
    datasets = data_store.list_datasets()
    return json.dumps({"datasets": datasets}, default=str)


# ----- OpenAI Tool Definitions -----

INGESTION_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "read_csv_file",
            "description": "Read a CSV file and store it as a named dataset. Use for .csv files.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the CSV file"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional, defaults to filename)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_excel_file",
            "description": "Read an Excel (.xlsx/.xls) file and store it as a named dataset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the Excel file"},
                    "sheet_name": {"type": "string", "description": "Specific sheet name to read (optional)"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_json_file",
            "description": "Read a JSON file and store it as a named dataset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the JSON file"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_parquet_file",
            "description": "Read a Parquet file and store it as a named dataset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the Parquet file"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_word_file",
            "description": "Read tables from a Word (.docx) file and store as a dataset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the Word document"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_sqlite_table",
            "description": "Read a table from a SQLite database. Use this for Snowflake/Databricks simulation.",
            "parameters": {
                "type": "object",
                "properties": {
                    "db_path": {"type": "string", "description": "Path to the SQLite database file"},
                    "table_name": {"type": "string", "description": "Name of the table to read"},
                    "dataset_name": {"type": "string", "description": "Name to assign to this dataset (optional)"},
                },
                "required": ["db_path", "table_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_available_files",
            "description": "List all data files available in sample_data/ and uploads/ directories.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_loaded_datasets",
            "description": "List all datasets currently loaded in memory with their metadata.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]

# Dispatcher
_TOOL_FN_MAP = {
    "read_csv_file": read_csv_file,
    "read_excel_file": read_excel_file,
    "read_json_file": read_json_file,
    "read_parquet_file": read_parquet_file,
    "read_word_file": read_word_file,
    "read_sqlite_table": read_sqlite_table,
    "list_available_files": list_available_files,
    "list_loaded_datasets": list_loaded_datasets,
}


def handle_tool_call(tool_call) -> str:
    """Dispatch an OpenAI tool call to the appropriate function."""
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    """Create a tool response message for OpenAI chat completion."""
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
