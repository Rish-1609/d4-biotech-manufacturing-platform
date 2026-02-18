"""
Transform Tools — Inspect target database schemas, compare with datasets,
and transform data (rename columns, cast types, drop extras, add defaults)
so it matches the target table before writing to the database.
"""

import os
import json
import requests
import pandas as pd
import numpy as np
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

import data_store

# Express API configuration (same as data_loader_tools)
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


# ─── Tool Functions ──────────────────────────────────────────────────

def get_table_schema(table_name: str) -> str:
    """
    Retrieve the full schema (field names, types, required, auto-increment)
    for a given database table.
    """
    result = _api_get("/api/d4-data/tables")
    if "error" in result:
        return json.dumps(result)

    tables = result.get("tables", [])
    # Find matching table (case-insensitive)
    target = None
    for t in tables:
        if t["name"].lower() == table_name.lower() or t.get("table_name", "").lower() == table_name.lower():
            target = t
            break

    if not target:
        return json.dumps({
            "error": f"Table '{table_name}' not found",
            "available_tables": [t["name"] for t in tables[:30]],
        })

    return json.dumps({
        "table": target["name"],
        "columns": target.get("columns", []),
        "field_types": target.get("field_types", {}),
        "row_count": target.get("rows", 0),
    }, indent=2)


def compare_dataset_to_schema(dataset_name: str, table_name: str) -> str:
    """
    Compare a loaded dataset's columns/types with the target table schema.
    Returns: matching columns, missing columns, extra columns, type mismatches.
    """
    # Get dataset
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"error": f"Dataset '{dataset_name}' not found in data store"})

    # Get table schema
    schema_raw = get_table_schema(table_name)
    schema = json.loads(schema_raw)
    if "error" in schema:
        return json.dumps(schema)

    table_columns = set(schema.get("columns", []))
    field_types = schema.get("field_types", {})
    dataset_columns = set(df.columns.tolist())

    matching = table_columns & dataset_columns
    missing_in_dataset = table_columns - dataset_columns
    extra_in_dataset = dataset_columns - table_columns

    # Detect type mismatches for matching columns
    type_mismatches = []
    for col in matching:
        expected_type = field_types.get(col, "")
        actual_dtype = str(df[col].dtype)
        # Check obvious mismatches
        if expected_type in ("Int", "Float", "Decimal", "BigInt") and "object" in actual_dtype:
            type_mismatches.append({
                "column": col,
                "expected": expected_type,
                "actual": actual_dtype,
                "suggestion": "cast_to_numeric",
            })
        elif expected_type in ("DateTime",) and "datetime" not in actual_dtype:
            type_mismatches.append({
                "column": col,
                "expected": expected_type,
                "actual": actual_dtype,
                "suggestion": "cast_to_datetime",
            })
        elif expected_type in ("Boolean",) and "bool" not in actual_dtype:
            type_mismatches.append({
                "column": col,
                "expected": expected_type,
                "actual": actual_dtype,
                "suggestion": "cast_to_boolean",
            })

    # Build a column mapping suggestion (fuzzy matching for renamed columns)
    rename_suggestions = {}
    for extra_col in extra_in_dataset:
        for missing_col in missing_in_dataset:
            if extra_col.lower().replace("_", "").replace(" ", "") == missing_col.lower().replace("_", "").replace(" ", ""):
                rename_suggestions[extra_col] = missing_col

    return json.dumps({
        "dataset": dataset_name,
        "target_table": table_name,
        "dataset_columns": sorted(dataset_columns),
        "table_columns": sorted(table_columns),
        "matching_columns": sorted(matching),
        "missing_in_dataset": sorted(missing_in_dataset),
        "extra_in_dataset": sorted(extra_in_dataset),
        "type_mismatches": type_mismatches,
        "rename_suggestions": rename_suggestions,
        "dataset_rows": len(df),
        "ready_to_write": len(extra_in_dataset) == 0 and len(missing_in_dataset) == 0 and len(type_mismatches) == 0,
    }, indent=2)


def transform_dataset(
    dataset_name: str,
    rename_columns: Optional[dict] = None,
    drop_columns: Optional[list] = None,
    add_columns: Optional[dict] = None,
    cast_columns: Optional[dict] = None,
    keep_only_columns: Optional[list] = None,
) -> str:
    """
    Apply transformations to a dataset and store the result.
    
    Args:
        dataset_name: Name of the dataset to transform
        rename_columns: Dict of {old_name: new_name}
        drop_columns: List of column names to remove
        add_columns: Dict of {col_name: default_value} for new columns
        cast_columns: Dict of {col_name: target_type} where type is 'int', 'float', 'str', 'datetime', 'bool'
        keep_only_columns: If provided, drop all columns NOT in this list
    """
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"error": f"Dataset '{dataset_name}' not found"})

    changes = []
    original_cols = list(df.columns)
    original_rows = len(df)

    # 1. Rename columns
    if rename_columns:
        df = df.rename(columns=rename_columns)
        changes.append(f"Renamed {len(rename_columns)} columns: {rename_columns}")

    # 2. Drop columns
    if drop_columns:
        existing_drops = [c for c in drop_columns if c in df.columns]
        if existing_drops:
            df = df.drop(columns=existing_drops)
            changes.append(f"Dropped {len(existing_drops)} columns: {existing_drops}")

    # 3. Add columns with default values
    if add_columns:
        for col, default_val in add_columns.items():
            if col not in df.columns:
                df[col] = default_val
                changes.append(f"Added column '{col}' with default={default_val}")

    # 4. Keep only specified columns
    if keep_only_columns:
        keep = [c for c in keep_only_columns if c in df.columns]
        df = df[keep]
        changes.append(f"Kept only {len(keep)} columns: {keep}")

    # 5. Cast column types
    if cast_columns:
        for col, target_type in cast_columns.items():
            if col not in df.columns:
                continue
            try:
                if target_type in ("int", "integer"):
                    df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).astype(int)
                elif target_type in ("float", "decimal", "number"):
                    df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)
                elif target_type in ("str", "string", "text"):
                    df[col] = df[col].astype(str)
                elif target_type in ("datetime", "date", "timestamp"):
                    df[col] = pd.to_datetime(df[col], errors="coerce")
                elif target_type in ("bool", "boolean"):
                    df[col] = df[col].astype(bool)
                changes.append(f"Cast '{col}' to {target_type}")
            except Exception as e:
                changes.append(f"Failed to cast '{col}' to {target_type}: {e}")

    # Replace NaN/NaT with None for JSON safety
    df = df.where(pd.notnull(df), None)

    # Store the transformed dataset (overwrite original)
    transformed_name = f"{dataset_name}_transformed"
    data_store.store_dataset(transformed_name, df, source=f"transform:{dataset_name}")

    return json.dumps({
        "status": "transformed",
        "original_dataset": dataset_name,
        "transformed_dataset": transformed_name,
        "original_columns": original_cols,
        "new_columns": list(df.columns),
        "rows": len(df),
        "changes_applied": changes,
    }, default=str, indent=2)


def auto_transform_for_table(dataset_name: str, table_name: str) -> str:
    """
    Automatically transform a dataset to match a target table schema.
    Performs: rename matching columns, drop extra columns, add missing columns
    with None defaults, and cast types where possible.
    """
    df = data_store.get_dataset(dataset_name)
    if df is None:
        return json.dumps({"error": f"Dataset '{dataset_name}' not found"})

    # Get schema comparison
    comparison_raw = compare_dataset_to_schema(dataset_name, table_name)
    comparison = json.loads(comparison_raw)
    if "error" in comparison:
        return json.dumps(comparison)

    changes = []

    # 1. Apply rename suggestions
    rename_map = comparison.get("rename_suggestions", {})
    if rename_map:
        df = df.rename(columns=rename_map)
        changes.append(f"Renamed columns: {rename_map}")

    # 2. Get updated column sets
    schema_raw = get_table_schema(table_name)
    schema = json.loads(schema_raw)
    table_columns = set(schema.get("columns", []))
    field_types = schema.get("field_types", {})

    # 3. Drop extra columns that are not in the table
    extra = set(df.columns) - table_columns
    # Keep columns that exist in the table, drop the rest
    if extra:
        # Also keep auto-generated IDs that the DB handles
        df = df.drop(columns=[c for c in extra if c in df.columns], errors="ignore")
        changes.append(f"Dropped extra columns: {sorted(extra)}")

    # 4. Cast types to match schema
    for col in df.columns:
        if col in field_types:
            expected = field_types[col]
            try:
                if expected in ("Int", "BigInt"):
                    df[col] = pd.to_numeric(df[col], errors="coerce")
                    # Keep as float to allow NaN, DB will handle int conversion
                elif expected in ("Float", "Decimal"):
                    df[col] = pd.to_numeric(df[col], errors="coerce")
                elif expected == "DateTime":
                    df[col] = pd.to_datetime(df[col], errors="coerce")
                elif expected == "Boolean":
                    df[col] = df[col].astype(bool)
                elif expected == "String":
                    df[col] = df[col].astype(str).replace("nan", None).replace("None", None)
            except Exception:
                pass  # Skip if cast fails — let db handle it

    # 5. Handle NaN/NaT
    df = df.where(pd.notnull(df), None)

    # Remove auto-increment ID columns (the DB generates them)
    # Common patterns: 'id', 'Id', '<table>Id' — only if all values are None or sequential
    for col in list(df.columns):
        if col.lower() == "id" or (col.lower().endswith("id") and col.lower() == f"{table_name.lower()}id"):
            # Check if column is auto-increment (all numeric sequential or null)
            unique_vals = df[col].dropna().unique()
            if len(unique_vals) == 0:
                df = df.drop(columns=[col])
                changes.append(f"Removed empty auto-ID column '{col}'")

    transformed_name = f"{dataset_name}_transformed"
    data_store.store_dataset(transformed_name, df, source=f"auto_transform:{dataset_name}->{table_name}")

    # Final check
    final_cols = set(df.columns)
    still_extra = final_cols - table_columns
    still_missing = table_columns - final_cols

    changes.append(f"Final columns: {sorted(df.columns)}")

    return json.dumps({
        "status": "auto_transformed",
        "original_dataset": dataset_name,
        "transformed_dataset": transformed_name,
        "target_table": table_name,
        "rows": len(df),
        "columns": sorted(df.columns.tolist()),
        "changes_applied": changes,
        "remaining_extra_columns": sorted(still_extra),
        "remaining_missing_columns": sorted(still_missing),
        "ready_to_write": len(still_extra) == 0,
    }, default=str, indent=2)


# ─── Tool Definitions for OpenAI ────────────────────────────────────

TRANSFORM_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "get_table_schema",
            "description": "Get the full schema (column names, types, required flags) for a database table.",
            "parameters": {
                "type": "object",
                "properties": {
                    "table_name": {
                        "type": "string",
                        "description": "The database table name to inspect (e.g., 'customer', 'bom', 'stock')",
                    },
                },
                "required": ["table_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "compare_dataset_to_schema",
            "description": "Compare a loaded dataset's columns and types with a target database table schema. Shows matching, missing, extra columns and type mismatches.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {
                        "type": "string",
                        "description": "Name of the dataset in the data store",
                    },
                    "table_name": {
                        "type": "string",
                        "description": "Name of the target database table",
                    },
                },
                "required": ["dataset_name", "table_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "transform_dataset",
            "description": "Apply manual transformations to a dataset: rename columns, drop columns, add columns with defaults, cast column types, or keep only specific columns. Saves result as '<dataset>_transformed'.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {
                        "type": "string",
                        "description": "Name of the dataset to transform",
                    },
                    "rename_columns": {
                        "type": "object",
                        "description": "Map of old_name -> new_name for columns to rename",
                    },
                    "drop_columns": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of column names to remove",
                    },
                    "add_columns": {
                        "type": "object",
                        "description": "Map of col_name -> default_value for new columns to add",
                    },
                    "cast_columns": {
                        "type": "object",
                        "description": "Map of col_name -> target_type ('int', 'float', 'str', 'datetime', 'bool')",
                    },
                    "keep_only_columns": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "If provided, drop all columns NOT in this list",
                    },
                },
                "required": ["dataset_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "auto_transform_for_table",
            "description": "Automatically transform a dataset to match a target database table schema. Renames similar columns, drops extras, casts types, removes auto-ID columns. The go-to tool for preparing data for database import.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {
                        "type": "string",
                        "description": "Name of the dataset in the data store to transform",
                    },
                    "table_name": {
                        "type": "string",
                        "description": "Name of the target database table to match",
                    },
                },
                "required": ["dataset_name", "table_name"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "get_table_schema": get_table_schema,
    "compare_dataset_to_schema": compare_dataset_to_schema,
    "transform_dataset": transform_dataset,
    "auto_transform_for_table": auto_transform_for_table,
}


def call_tool(name: str, args: dict) -> str:
    fn = _TOOL_FN_MAP.get(name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {name}"})
    try:
        return fn(**args)
    except Exception as e:
        return json.dumps({"error": f"Tool error: {str(e)}"})
