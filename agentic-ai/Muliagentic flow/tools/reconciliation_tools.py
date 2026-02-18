"""
Tool definitions for the Data Reconciliation agent.
Compares datasets on common attributes and identifies discrepancies.
"""

import json
import pandas as pd
import numpy as np
import data_store


def reconcile_datasets(source_dataset: str, target_dataset: str,
                       source_key: str, target_key: str,
                       compare_columns: str = "") -> str:
    """Reconcile two datasets on common keys. Compare specified columns or all overlapping columns."""
    try:
        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None:
            return json.dumps({"error": f"Source '{source_dataset}' not found."})
        if tgt_df is None:
            return json.dumps({"error": f"Target '{target_dataset}' not found."})

        # Determine columns to compare
        if compare_columns:
            cols = [c.strip() for c in compare_columns.split(",")]
        else:
            # Find overlapping column names (excluding keys)
            cols = [c for c in src_df.columns if c in tgt_df.columns and c not in [source_key, target_key]]

        # Merge on keys
        merged = pd.merge(
            src_df, tgt_df,
            left_on=source_key, right_on=target_key,
            how="outer", suffixes=("_src", "_tgt"), indicator=True
        )

        # Count match types
        both = int((merged["_merge"] == "both").sum())
        left_only = int((merged["_merge"] == "left_only").sum())
        right_only = int((merged["_merge"] == "right_only").sum())

        # Find value discrepancies in matched rows
        matched = merged[merged["_merge"] == "both"]
        discrepancies = []

        for col in cols:
            src_col = f"{col}_src" if f"{col}_src" in matched.columns else col
            tgt_col = f"{col}_tgt" if f"{col}_tgt" in matched.columns else col

            if src_col in matched.columns and tgt_col in matched.columns:
                mask = matched[src_col].astype(str) != matched[tgt_col].astype(str)
                mismatch_count = int(mask.sum())
                if mismatch_count > 0:
                    sample = matched[mask][[source_key if source_key in matched.columns else f"{source_key}_src",
                                            src_col, tgt_col]].head(5)
                    discrepancies.append({
                        "column": col,
                        "mismatches": mismatch_count,
                        "mismatch_pct": round(mismatch_count / max(both, 1) * 100, 2),
                        "sample_mismatches": sample.to_dict(orient="records"),
                    })

        # Overall reconciliation score
        total_comparisons = both * max(len(cols), 1)
        total_mismatches = sum(d["mismatches"] for d in discrepancies)
        recon_score = round((1 - total_mismatches / max(total_comparisons, 1)) * 100, 2)

        return json.dumps({
            "source": source_dataset,
            "target": target_dataset,
            "join_keys": {"source": source_key, "target": target_key},
            "source_rows": len(src_df),
            "target_rows": len(tgt_df),
            "matched_rows": both,
            "source_only_rows": left_only,
            "target_only_rows": right_only,
            "columns_compared": cols if cols else "none (no overlapping columns)",
            "discrepancies": discrepancies,
            "reconciliation_score_pct": recon_score,
            "status": "GOOD" if recon_score >= 95 else "WARNING" if recon_score >= 80 else "CRITICAL",
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def aggregate_reconciliation(source_dataset: str, target_dataset: str,
                              group_column: str, agg_column: str, agg_function: str = "sum") -> str:
    """Reconcile aggregated values between datasets. E.g., compare total sales by product."""
    try:
        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None or tgt_df is None:
            return json.dumps({"error": "One or both datasets not found."})

        src_agg = src_df.groupby(group_column)[agg_column].agg(agg_function).reset_index()
        src_agg.columns = [group_column, "source_value"]

        tgt_agg = tgt_df.groupby(group_column)[agg_column].agg(agg_function).reset_index()
        tgt_agg.columns = [group_column, "target_value"]

        comparison = pd.merge(src_agg, tgt_agg, on=group_column, how="outer")
        comparison["source_value"] = comparison["source_value"].fillna(0)
        comparison["target_value"] = comparison["target_value"].fillna(0)
        comparison["difference"] = comparison["source_value"] - comparison["target_value"]
        comparison["diff_pct"] = np.where(
            comparison["source_value"] != 0,
            (comparison["difference"] / comparison["source_value"] * 100).round(2),
            np.where(comparison["target_value"] != 0, -100.0, 0.0)
        )

        mismatches = comparison[comparison["difference"] != 0]

        return json.dumps({
            "source": source_dataset,
            "target": target_dataset,
            "group_column": group_column,
            "agg_column": agg_column,
            "agg_function": agg_function,
            "total_groups": len(comparison),
            "matching_groups": len(comparison) - len(mismatches),
            "mismatching_groups": len(mismatches),
            "results": comparison.round(2).to_dict(orient="records"),
            "status": "GOOD" if len(mismatches) == 0 else "WARNING",
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def key_coverage_check(source_dataset: str, target_dataset: str,
                        source_key: str, target_key: str) -> str:
    """Check how well keys from one dataset are covered in another."""
    try:
        src_df = data_store.get_dataset(source_dataset)
        tgt_df = data_store.get_dataset(target_dataset)
        if src_df is None or tgt_df is None:
            return json.dumps({"error": "One or both datasets not found."})

        src_keys = set(src_df[source_key].dropna().astype(str))
        tgt_keys = set(tgt_df[target_key].dropna().astype(str))

        overlap = src_keys & tgt_keys
        src_only = src_keys - tgt_keys
        tgt_only = tgt_keys - src_keys

        return json.dumps({
            "source_dataset": source_dataset,
            "target_dataset": target_dataset,
            "source_key": source_key,
            "target_key": target_key,
            "source_unique_keys": len(src_keys),
            "target_unique_keys": len(tgt_keys),
            "matching_keys": len(overlap),
            "source_coverage_pct": round(len(overlap) / max(len(src_keys), 1) * 100, 2),
            "target_coverage_pct": round(len(overlap) / max(len(tgt_keys), 1) * 100, 2),
            "source_only_keys": len(src_only),
            "target_only_keys": len(tgt_only),
            "sample_source_only": sorted(list(src_only))[:10],
            "sample_target_only": sorted(list(tgt_only))[:10],
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


# ----- OpenAI Tool Definitions -----

RECONCILIATION_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "reconcile_datasets",
            "description": "Reconcile two datasets row-by-row on matching keys. Finds value discrepancies in shared columns.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Source dataset name"},
                    "target_dataset": {"type": "string", "description": "Target dataset name"},
                    "source_key": {"type": "string", "description": "Key column in source dataset"},
                    "target_key": {"type": "string", "description": "Key column in target dataset"},
                    "compare_columns": {"type": "string", "description": "Comma-separated columns to compare (optional, defaults to all shared columns)"},
                },
                "required": ["source_dataset", "target_dataset", "source_key", "target_key"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "aggregate_reconciliation",
            "description": "Compare aggregated values between datasets. E.g., total sales by product in both systems.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Source dataset name"},
                    "target_dataset": {"type": "string", "description": "Target dataset name"},
                    "group_column": {"type": "string", "description": "Column to group by"},
                    "agg_column": {"type": "string", "description": "Column to aggregate"},
                    "agg_function": {"type": "string", "description": "Aggregation: sum, mean, count, min, max", "enum": ["sum", "mean", "count", "min", "max"]},
                },
                "required": ["source_dataset", "target_dataset", "group_column", "agg_column"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "key_coverage_check",
            "description": "Check key overlap/coverage between two datasets. Shows matching, source-only, target-only keys.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source_dataset": {"type": "string", "description": "Source dataset name"},
                    "target_dataset": {"type": "string", "description": "Target dataset name"},
                    "source_key": {"type": "string", "description": "Key column in source"},
                    "target_key": {"type": "string", "description": "Key column in target"},
                },
                "required": ["source_dataset", "target_dataset", "source_key", "target_key"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "reconcile_datasets": reconcile_datasets,
    "aggregate_reconciliation": aggregate_reconciliation,
    "key_coverage_check": key_coverage_check,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
