"""
Data Loader Tools — Fetch data from the D4 application database (MySQL via Express API)
and load/write data to the system. Uses the Express server's system token for auth.
"""

import os
import json
import requests
import pandas as pd
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

import data_store

# Express API configuration
EXPRESS_BASE_URL = os.getenv("EXPRESS_API_URL", "http://localhost:5000")
SYSTEM_TOKEN = os.getenv("SYSTEM_TOKEN", "system-api-token-12345-for-internal-tools")

_HEADERS = {
    "x-system-token": SYSTEM_TOKEN,
    "Content-Type": "application/json",
}


def _api_get(path: str, params: dict = None) -> dict:
    """Helper: GET request to Express API."""
    try:
        resp = requests.get(f"{EXPRESS_BASE_URL}{path}", headers=_HEADERS, params=params, timeout=30)
        resp.raise_for_status()
        return resp.json()
    except requests.exceptions.ConnectionError:
        return {"error": f"Cannot connect to Express server at {EXPRESS_BASE_URL}. Is it running?"}
    except Exception as e:
        return {"error": str(e)}


def _api_post(path: str, body: dict) -> dict:
    """Helper: POST request to Express API."""
    try:
        resp = requests.post(f"{EXPRESS_BASE_URL}{path}", headers=_HEADERS, json=body, timeout=30)
        resp.raise_for_status()
        return resp.json()
    except requests.exceptions.ConnectionError:
        return {"error": f"Cannot connect to Express server at {EXPRESS_BASE_URL}. Is it running?"}
    except Exception as e:
        return {"error": str(e)}


# ─── Tool Functions ──────────────────────────────────────────────────

def list_database_tables() -> str:
    """List all available database tables in the D4 system."""
    result = _api_get("/api/d4-data/tables")
    if "error" in result:
        return json.dumps(result)
    return json.dumps(result, indent=2)


def fetch_table_data(table_name: str, limit: int = 1000, offset: int = 0,
                     where: str = "") -> str:
    """
    Fetch data from a database table and load it into the data store.
    Returns dataset info after loading.
    """
    params = {"limit": limit, "offset": offset}
    if where:
        params["where"] = where

    result = _api_get(f"/api/d4-data/tables/{table_name}", params)
    if "error" in result:
        return json.dumps(result)

    rows = result.get("data", [])
    if not rows:
        return json.dumps({"status": "empty", "message": f"No data found in table '{table_name}'"})

    # Convert to DataFrame and store
    df = pd.DataFrame(rows)
    dataset_name = f"db_{table_name}"
    data_store.store_dataset(dataset_name, df, source=f"database:{table_name}")

    return json.dumps({
        "status": "loaded",
        "dataset_name": dataset_name,
        "table": table_name,
        "rows": len(df),
        "columns": list(df.columns),
        "preview": df.head(5).to_dict(orient="records"),
    }, default=str)


def write_to_database(table_name: str, data: list) -> str:
    """
    Write/append data to a database table.
    data: list of row dicts to insert.
    """
    if not data or not isinstance(data, list):
        return json.dumps({"error": "data must be a non-empty list of row objects"})

    result = _api_post(f"/api/d4-data/tables/{table_name}", {"rows": data})
    return json.dumps(result, default=str)


def write_dataset_to_database(dataset_name: str, table_name: str) -> str:
    """
    Write a loaded dataset from the data store to a database table.
    """
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"error": f"Dataset '{dataset_name}' not found in data store"})

    rows = df.to_dict(orient="records")
    # Convert non-serializable types
    for row in rows:
        for k, v in row.items():
            if pd.isna(v):
                row[k] = None
            elif hasattr(v, 'isoformat'):
                row[k] = v.isoformat()

    return write_to_database(table_name, rows)


def list_loaded_datasets() -> str:
    """List all currently loaded datasets in the data store."""
    datasets = data_store.list_datasets()
    return json.dumps(datasets, default=str, indent=2)


# ─── Tool Definitions for OpenAI ────────────────────────────────────

DATA_LOADER_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "list_database_tables",
            "description": "List all available database tables in the D4 system (customers, suppliers, inventory, production, finance, etc.)",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fetch_table_data",
            "description": "Fetch data from a database table and load it as a dataset. Supports pagination with limit/offset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "table_name": {
                        "type": "string",
                        "description": "Name of the database table to fetch (e.g., 'customer', 'supplier', 'stock', 'rawmaterial', 'productionorder', etc.)",
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Maximum number of rows to fetch (default 1000)",
                        "default": 1000,
                    },
                    "offset": {
                        "type": "integer",
                        "description": "Number of rows to skip (for pagination)",
                        "default": 0,
                    },
                },
                "required": ["table_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "write_to_database",
            "description": "Write/append rows of data to a database table. Used for inserting new records.",
            "parameters": {
                "type": "object",
                "properties": {
                    "table_name": {
                        "type": "string",
                        "description": "Name of the database table to write to",
                    },
                    "data": {
                        "type": "array",
                        "items": {"type": "object"},
                        "description": "Array of row objects to insert into the table",
                    },
                },
                "required": ["table_name", "data"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "write_dataset_to_database",
            "description": "Write a loaded dataset from the data store to a database table. Useful for importing uploaded CSV/Excel data into the system database.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {
                        "type": "string",
                        "description": "Name of the dataset in the data store to write",
                    },
                    "table_name": {
                        "type": "string",
                        "description": "Name of the database table to write to",
                    },
                },
                "required": ["dataset_name", "table_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_loaded_datasets",
            "description": "List all datasets currently loaded in the data store",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
]

_TOOL_FN_MAP = {
    "list_database_tables": list_database_tables,
    "fetch_table_data": fetch_table_data,
    "write_to_database": write_to_database,
    "write_dataset_to_database": write_dataset_to_database,
    "list_loaded_datasets": list_loaded_datasets,
}


def call_tool(name: str, args: dict) -> str:
    fn = _TOOL_FN_MAP.get(name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {name}"})
    try:
        return fn(**args)
    except Exception as e:
        return json.dumps({"error": f"Tool error: {str(e)}"})
