"""
Tool definitions for the Data Mapping agent.
Maps attributes between multiple datasets using fuzzy matching + LLM reasoning.
"""

import json
import pandas as pd
import numpy as np
import data_store


def get_dataset_schemas(dataset_names: str) -> str:
    """Get column schemas for multiple datasets (comma-separated names)."""
    try:
        names = [n.strip() for n in dataset_names.split(",")]
        schemas = {}
        for name in names:
            info = data_store.get_dataset_info(name)
            if info is None:
                schemas[name] = {"error": f"Dataset '{name}' not found."}
            else:
                df = data_store.get_dataset(name)
                col_details = []
                for col in df.columns:
                    sample_vals = df[col].dropna().head(3).tolist()
                    col_details.append({
                        "column": col,
                        "dtype": str(df[col].dtype),
                        "null_pct": round(df[col].isnull().sum() / len(df) * 100, 1),
                        "unique_count": int(df[col].nunique()),
                        "sample_values": [str(v) for v in sample_vals],
                    })
                schemas[name] = {
                    "rows": len(df),
                    "columns": col_details,
                }
        return json.dumps(schemas, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def fuzzy_column_match(source_dataset: str, target_dataset: str) -> str:
    """Find potential column matches between two datasets using name similarity and value overlap."""
    try:
        from fuzzywuzzy import fuzz

        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None:
            return json.dumps({"error": f"Source '{source_dataset}' not found."})
        if tgt_df is None:
            return json.dumps({"error": f"Target '{target_dataset}' not found."})

        matches = []
        for src_col in src_df.columns:
            for tgt_col in tgt_df.columns:
                # Name similarity
                name_score = fuzz.token_sort_ratio(
                    src_col.lower().replace("_", " "),
                    tgt_col.lower().replace("_", " ")
                )

                # Value overlap (for categorical/string columns)
                value_score = 0
                if src_df[src_col].dtype == object and tgt_df[tgt_col].dtype == object:
                    src_vals = set(src_df[src_col].dropna().astype(str).unique())
                    tgt_vals = set(tgt_df[tgt_col].dropna().astype(str).unique())
                    if src_vals and tgt_vals:
                        overlap = len(src_vals & tgt_vals)
                        value_score = round(overlap / min(len(src_vals), len(tgt_vals)) * 100, 1)

                # Type compatibility
                type_match = str(src_df[src_col].dtype) == str(tgt_df[tgt_col].dtype)

                combined_score = round(name_score * 0.5 + value_score * 0.3 + (30 if type_match else 0) * 0.2, 1)

                if combined_score > 30:  # Only show reasonable matches
                    matches.append({
                        "source_column": src_col,
                        "target_column": tgt_col,
                        "name_similarity": name_score,
                        "value_overlap_pct": value_score,
                        "type_compatible": type_match,
                        "combined_score": combined_score,
                        "confidence": "HIGH" if combined_score > 70 else "MEDIUM" if combined_score > 50 else "LOW",
                    })

        matches.sort(key=lambda x: x["combined_score"], reverse=True)

        return json.dumps({
            "source": source_dataset,
            "target": target_dataset,
            "potential_matches": matches[:20],
        }, default=str)
    except ImportError:
        return json.dumps({"error": "fuzzywuzzy not installed. Install with: pip install fuzzywuzzy python-Levenshtein"})
    except Exception as e:
        return json.dumps({"error": str(e)})


def validate_mapping(source_dataset: str, target_dataset: str, source_column: str, target_column: str) -> str:
    """Validate a proposed column mapping by checking value overlap and type compatibility."""
    try:
        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None or tgt_df is None:
            return json.dumps({"error": "One or both datasets not found."})

        src_vals = set(src_df[source_column].dropna().astype(str).unique())
        tgt_vals = set(tgt_df[target_column].dropna().astype(str).unique())

        overlap = src_vals & tgt_vals
        src_only = src_vals - tgt_vals
        tgt_only = tgt_vals - src_vals

        return json.dumps({
            "source": f"{source_dataset}.{source_column}",
            "target": f"{target_dataset}.{target_column}",
            "source_unique_values": len(src_vals),
            "target_unique_values": len(tgt_vals),
            "overlapping_values": len(overlap),
            "overlap_pct": round(len(overlap) / max(len(src_vals), 1) * 100, 1),
            "source_only_count": len(src_only),
            "target_only_count": len(tgt_only),
            "sample_overlap": list(overlap)[:10],
            "sample_source_only": list(src_only)[:10],
            "sample_target_only": list(tgt_only)[:10],
            "status": "GOOD" if len(overlap) / max(len(src_vals), 1) > 0.8 else "WARNING",
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def apply_mapping_join(source_dataset: str, target_dataset: str, source_key: str, target_key: str, 
                       join_type: str = "inner", result_name: str = "") -> str:
    """Join two datasets on mapped keys. Stores result as a new dataset."""
    try:
        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None or tgt_df is None:
            return json.dumps({"error": "One or both datasets not found."})

        valid_joins = ["inner", "left", "right", "outer"]
        if join_type not in valid_joins:
            return json.dumps({"error": f"Invalid join_type. Use: {valid_joins}"})

        merged = pd.merge(src_df, tgt_df, left_on=source_key, right_on=target_key, how=join_type, suffixes=("_src", "_tgt"))
        name = result_name or f"mapped_{source_dataset}_{target_dataset}"
        data_store.store_dataset(name, merged, source=f"mapping:{source_dataset}+{target_dataset}")

        return json.dumps({
            "status": "success",
            "result_dataset": name,
            "source_rows": len(src_df),
            "target_rows": len(tgt_df),
            "joined_rows": len(merged),
            "join_type": join_type,
            "columns": list(merged.columns),
            "sample": merged.head(3).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


# ----- OpenAI Tool Definitions -----

MAPPING_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "get_dataset_schemas",
            "description": "Get column schemas for multiple datasets. Provide comma-separated dataset names.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_names": {"type": "string", "description": "Comma-separated dataset names to compare"},
                },
                "required": ["dataset_names"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fuzzy_column_match",
            "description": "Find potential column matches between two datasets using name similarity and value overlap.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Name of the source dataset"},
                    "target_dataset": {"type": "string", "description": "Name of the target dataset"},
                },
                "required": ["source_dataset", "target_dataset"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "validate_mapping",
            "description": "Validate a proposed column mapping by checking value overlap and compatibility.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Source dataset name"},
                    "target_dataset": {"type": "string", "description": "Target dataset name"},
                    "source_column": {"type": "string", "description": "Column in source dataset"},
                    "target_column": {"type": "string", "description": "Column in target dataset"},
                },
                "required": ["source_dataset", "target_dataset", "source_column", "target_column"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "apply_mapping_join",
            "description": "Join two datasets on mapped key columns. Stores result as a new dataset.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Source dataset name"},
                    "target_dataset": {"type": "string", "description": "Target dataset name"},
                    "source_key": {"type": "string", "description": "Join key column in source"},
                    "target_key": {"type": "string", "description": "Join key column in target"},
                    "join_type": {"type": "string", "description": "Join type: inner, left, right, outer", "enum": ["inner", "left", "right", "outer"]},
                    "result_name": {"type": "string", "description": "Name for the joined result dataset (optional)"},
                },
                "required": ["source_dataset", "target_dataset", "source_key", "target_key"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "get_dataset_schemas": get_dataset_schemas,
    "fuzzy_column_match": fuzzy_column_match,
    "validate_mapping": validate_mapping,
    "apply_mapping_join": apply_mapping_join,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
