"""
Tool definitions for the Data Profiling agent.
Computes data quality metrics: completeness, duplicates, conformity, pattern validation.
"""

import json
import re
import pandas as pd
import numpy as np
import data_store


def completeness_check(dataset_name: str) -> str:
    """Check data completeness: null counts, fill rates per column, overall completeness score."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        total_cells = len(df) * len(df.columns)
        null_cells = int(df.isnull().sum().sum())
        completeness_score = round((1 - null_cells / total_cells) * 100, 2) if total_cells > 0 else 0

        col_report = []
        for col in df.columns:
            nulls = int(df[col].isnull().sum())
            fill_rate = round((1 - nulls / len(df)) * 100, 2) if len(df) > 0 else 0
            col_report.append({
                "column": col,
                "null_count": nulls,
                "fill_rate_pct": fill_rate,
                "status": "GOOD" if fill_rate >= 95 else "WARNING" if fill_rate >= 80 else "CRITICAL",
            })

        return json.dumps({
            "dataset_name": dataset_name,
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "total_cells": total_cells,
            "null_cells": null_cells,
            "overall_completeness_pct": completeness_score,
            "overall_status": "GOOD" if completeness_score >= 95 else "WARNING" if completeness_score >= 80 else "CRITICAL",
            "column_details": col_report,
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def duplicate_detection(dataset_name: str, subset_columns: str = "") -> str:
    """Detect duplicate rows in a dataset. Optionally check duplicates on specific columns."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        subset = [c.strip() for c in subset_columns.split(",") if c.strip()] if subset_columns else None

        if subset:
            for c in subset:
                if c not in df.columns:
                    return json.dumps({"error": f"Column '{c}' not found. Available: {list(df.columns)}"})

        dup_mask = df.duplicated(subset=subset, keep=False)
        dup_count = int(dup_mask.sum())
        dup_groups = int(df.duplicated(subset=subset, keep="first").sum())

        sample_dups = df[dup_mask].head(10).to_dict(orient="records") if dup_count > 0 else []

        return json.dumps({
            "dataset_name": dataset_name,
            "total_rows": len(df),
            "duplicate_rows": dup_count,
            "unique_duplicate_groups": dup_groups,
            "duplicate_pct": round(dup_groups / len(df) * 100, 2) if len(df) > 0 else 0,
            "subset_columns": subset or "all columns",
            "status": "GOOD" if dup_groups == 0 else "WARNING" if dup_groups < 10 else "CRITICAL",
            "sample_duplicates": sample_dups,
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def type_conformity_check(dataset_name: str) -> str:
    """Check if column values conform to their expected types (e.g., numeric cols have no strings)."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        issues = []
        for col in df.columns:
            col_data = df[col].dropna()
            if len(col_data) == 0:
                issues.append({"column": col, "issue": "All values are null", "severity": "CRITICAL"})
                continue

            # Check if object column should be numeric
            if col_data.dtype == object:
                numeric_count = 0
                for val in col_data.head(100):
                    try:
                        float(str(val).replace(",", ""))
                        numeric_count += 1
                    except (ValueError, TypeError):
                        pass
                if numeric_count > len(col_data.head(100)) * 0.8:
                    issues.append({
                        "column": col,
                        "issue": f"Appears numeric but stored as text ({numeric_count}/100 sample values are numeric)",
                        "severity": "WARNING",
                    })

            # Check for mixed types in object columns
            if col_data.dtype == object:
                types_found = set()
                for val in col_data.head(200):
                    try:
                        float(val)
                        types_found.add("numeric")
                    except (ValueError, TypeError):
                        if isinstance(val, str):
                            types_found.add("string")
                        else:
                            types_found.add(type(val).__name__)
                if len(types_found) > 1:
                    issues.append({
                        "column": col,
                        "issue": f"Mixed types detected: {types_found}",
                        "severity": "WARNING",
                    })

        return json.dumps({
            "dataset_name": dataset_name,
            "columns_checked": len(df.columns),
            "issues_found": len(issues),
            "overall_status": "GOOD" if len(issues) == 0 else "WARNING" if len(issues) < 3 else "CRITICAL",
            "issues": issues,
            "column_types": {c: str(t) for c, t in df.dtypes.items()},
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def pattern_validation(dataset_name: str, column_name: str, pattern: str, pattern_description: str = "") -> str:
    """Validate column values against a regex pattern. E.g. email format, ID format, date format."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})
        if column_name not in df.columns:
            return json.dumps({"error": f"Column '{column_name}' not found."})

        col = df[column_name].dropna().astype(str)
        matches = col.apply(lambda x: bool(re.match(pattern, x)))
        conforming = int(matches.sum())
        non_conforming = len(col) - conforming
        violations = col[~matches].head(10).tolist()

        return json.dumps({
            "column": column_name,
            "pattern": pattern,
            "pattern_description": pattern_description or "Custom pattern",
            "total_non_null": len(col),
            "conforming": conforming,
            "non_conforming": non_conforming,
            "conformity_pct": round(conforming / len(col) * 100, 2) if len(col) > 0 else 0,
            "status": "GOOD" if non_conforming == 0 else "WARNING" if non_conforming < 5 else "CRITICAL",
            "sample_violations": violations,
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def business_rule_check(dataset_name: str, rule_expression: str, rule_description: str) -> str:
    """Check a business rule expressed as a pandas query. E.g. 'unit_price > 0', 'quantity >= 1'."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        try:
            passing = df.query(rule_expression)
        except Exception as qe:
            return json.dumps({"error": f"Invalid rule expression '{rule_expression}': {str(qe)}"})

        failing = df[~df.index.isin(passing.index)]
        pass_rate = round(len(passing) / len(df) * 100, 2) if len(df) > 0 else 0

        return json.dumps({
            "rule_description": rule_description,
            "rule_expression": rule_expression,
            "total_rows": len(df),
            "passing": len(passing),
            "failing": len(failing),
            "pass_rate_pct": pass_rate,
            "status": "GOOD" if pass_rate >= 99 else "WARNING" if pass_rate >= 90 else "CRITICAL",
            "sample_failures": failing.head(5).to_dict(orient="records"),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def full_profiling_report(dataset_name: str) -> str:
    """Generate a comprehensive data quality profiling report covering completeness, duplicates, types."""
    try:
        completeness = json.loads(completeness_check(dataset_name))
        duplicates = json.loads(duplicate_detection(dataset_name))
        conformity = json.loads(type_conformity_check(dataset_name))

        if "error" in completeness:
            return json.dumps(completeness)

        # Compute overall score
        scores = []
        if "overall_completeness_pct" in completeness:
            scores.append(completeness["overall_completeness_pct"])
        if "duplicate_pct" in duplicates:
            scores.append(100 - duplicates["duplicate_pct"])
        if "issues_found" in conformity:
            conformity_score = max(0, 100 - conformity["issues_found"] * 15)
            scores.append(conformity_score)

        overall_score = round(sum(scores) / len(scores), 1) if scores else 0

        return json.dumps({
            "dataset_name": dataset_name,
            "overall_quality_score": overall_score,
            "overall_status": "GOOD" if overall_score >= 90 else "WARNING" if overall_score >= 70 else "CRITICAL",
            "completeness": completeness,
            "duplicates": duplicates,
            "type_conformity": conformity,
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


# ----- OpenAI Tool Definitions -----

PROFILING_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "completeness_check",
            "description": "Check data completeness: null counts, fill rates per column, overall score.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset"},
                },
                "required": ["dataset_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "duplicate_detection",
            "description": "Detect duplicate rows. Optionally specify columns to check as comma-separated list.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "subset_columns": {"type": "string", "description": "Comma-separated column names for subset duplicate check (optional)"},
                },
                "required": ["dataset_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "type_conformity_check",
            "description": "Check if column values conform to expected data types. Detects mixed types and mistyped columns.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                },
                "required": ["dataset_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "pattern_validation",
            "description": "Validate column values against a regex pattern (e.g., email, ID format, dates).",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "column_name": {"type": "string", "description": "Column to validate"},
                    "pattern": {"type": "string", "description": "Regex pattern to match against"},
                    "pattern_description": {"type": "string", "description": "Human description of the pattern"},
                },
                "required": ["dataset_name", "column_name", "pattern"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "business_rule_check",
            "description": "Check rows against a business rule (pandas query expression). E.g., 'unit_price > 0'.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "rule_expression": {"type": "string", "description": "Pandas query expression representing the rule"},
                    "rule_description": {"type": "string", "description": "Human-readable description of the rule"},
                },
                "required": ["dataset_name", "rule_expression", "rule_description"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "full_profiling_report",
            "description": "Generate a comprehensive data quality report: completeness + duplicates + type conformity in one call.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                },
                "required": ["dataset_name"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "completeness_check": completeness_check,
    "duplicate_detection": duplicate_detection,
    "type_conformity_check": type_conformity_check,
    "pattern_validation": pattern_validation,
    "business_rule_check": business_rule_check,
    "full_profiling_report": full_profiling_report,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
