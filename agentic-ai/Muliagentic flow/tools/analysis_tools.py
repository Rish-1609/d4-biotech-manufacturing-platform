"""
Tool definitions for the Data Analysis agent.
Provides statistical analysis, insights, and data exploration capabilities.
"""

import json
import pandas as pd
import numpy as np
import data_store


def describe_dataset(dataset_name: str) -> str:
    """Get comprehensive summary statistics of a dataset including shape, dtypes, describe(), nulls."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found. Use list_loaded_datasets to see available datasets."})

        desc = df.describe(include="all").round(2)
        null_counts = df.isnull().sum()
        null_pct = (null_counts / len(df) * 100).round(2)

        result = {
            "dataset_name": dataset_name,
            "shape": {"rows": len(df), "columns": len(df.columns)},
            "columns": list(df.columns),
            "dtypes": {c: str(t) for c, t in df.dtypes.items()},
            "null_counts": null_counts.to_dict(),
            "null_pct": null_pct.to_dict(),
            "numeric_summary": desc.select_dtypes(include=[np.number]).to_dict() if not desc.select_dtypes(include=[np.number]).empty else {},
            "categorical_columns": list(df.select_dtypes(include=["object", "category"]).columns),
            "numeric_columns": list(df.select_dtypes(include=[np.number]).columns),
            "sample_rows": df.head(5).to_dict(orient="records"),
        }
        return json.dumps(result, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def column_statistics(dataset_name: str, column_name: str) -> str:
    """Get detailed statistics for a specific column including distribution info."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})
        if column_name not in df.columns:
            return json.dumps({"error": f"Column '{column_name}' not found. Available: {list(df.columns)}"})

        col = df[column_name]
        stats = {
            "column": column_name,
            "dtype": str(col.dtype),
            "count": int(col.count()),
            "nulls": int(col.isnull().sum()),
            "null_pct": round(col.isnull().sum() / len(col) * 100, 2),
            "unique_count": int(col.nunique()),
        }

        if pd.api.types.is_numeric_dtype(col):
            stats.update({
                "mean": round(float(col.mean()), 4),
                "median": round(float(col.median()), 4),
                "std": round(float(col.std()), 4),
                "min": float(col.min()),
                "max": float(col.max()),
                "q25": float(col.quantile(0.25)),
                "q75": float(col.quantile(0.75)),
                "skewness": round(float(col.skew()), 4),
            })
        else:
            vc = col.value_counts().head(10)
            stats["top_values"] = {str(k): int(v) for k, v in vc.items()}

        return json.dumps(stats, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def correlation_analysis(dataset_name: str) -> str:
    """Compute correlation matrix for all numeric columns in the dataset."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        numeric_df = df.select_dtypes(include=[np.number])
        if numeric_df.empty:
            return json.dumps({"error": "No numeric columns found for correlation."})

        corr = numeric_df.corr().round(3)
        # Find strong correlations (|r| > 0.5, excluding self)
        strong = []
        for i in range(len(corr.columns)):
            for j in range(i+1, len(corr.columns)):
                val = corr.iloc[i, j]
                if abs(val) > 0.5:
                    strong.append({
                        "col1": corr.columns[i],
                        "col2": corr.columns[j],
                        "correlation": float(val),
                    })

        return json.dumps({
            "correlation_matrix": corr.to_dict(),
            "strong_correlations": strong,
            "columns_analyzed": list(corr.columns),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def detect_outliers(dataset_name: str, column_name: str, method: str = "iqr") -> str:
    """Detect outliers in a numeric column using IQR method."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})
        if column_name not in df.columns:
            return json.dumps({"error": f"Column '{column_name}' not found."})

        col = df[column_name].dropna()
        if not pd.api.types.is_numeric_dtype(col):
            return json.dumps({"error": f"Column '{column_name}' is not numeric."})

        q1 = col.quantile(0.25)
        q3 = col.quantile(0.75)
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr

        outliers = df[(df[column_name] < lower) | (df[column_name] > upper)]

        return json.dumps({
            "column": column_name,
            "method": "IQR",
            "q1": float(q1),
            "q3": float(q3),
            "iqr": float(iqr),
            "lower_bound": float(lower),
            "upper_bound": float(upper),
            "outlier_count": len(outliers),
            "outlier_pct": round(len(outliers) / len(df) * 100, 2),
            "outlier_values": outliers[column_name].head(20).tolist(),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def value_distribution(dataset_name: str, column_name: str, top_n: int = 15) -> str:
    """Get value distribution/frequency for a column."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})
        if column_name not in df.columns:
            return json.dumps({"error": f"Column '{column_name}' not found."})

        col = df[column_name]
        vc = col.value_counts().head(top_n)
        pct = (vc / len(col) * 100).round(2)

        return json.dumps({
            "column": column_name,
            "total_rows": len(col),
            "unique_values": int(col.nunique()),
            "distribution": {str(k): {"count": int(v), "pct": float(pct[k])} for k, v in vc.items()},
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def group_by_analysis(dataset_name: str, group_column: str, agg_column: str, agg_function: str = "sum") -> str:
    """Perform group-by aggregation. agg_function can be: sum, mean, count, min, max."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        valid_aggs = ["sum", "mean", "count", "min", "max"]
        if agg_function not in valid_aggs:
            return json.dumps({"error": f"Invalid agg_function. Use one of: {valid_aggs}"})

        grouped = df.groupby(group_column)[agg_column].agg(agg_function).reset_index()
        grouped.columns = [group_column, f"{agg_column}_{agg_function}"]
        grouped = grouped.sort_values(grouped.columns[1], ascending=False)

        return json.dumps({
            "group_column": group_column,
            "agg_column": agg_column,
            "agg_function": agg_function,
            "results": grouped.head(25).to_dict(orient="records"),
            "total_groups": len(grouped),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


# ----- OpenAI Tool Definitions -----

ANALYSIS_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "describe_dataset",
            "description": "Get comprehensive summary statistics of a dataset: shape, dtypes, null counts, numeric summary, sample rows.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset to describe"},
                },
                "required": ["dataset_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "column_statistics",
            "description": "Get detailed statistics for a specific column: distribution, mean, median, top values, etc.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "column_name": {"type": "string", "description": "Name of the column to analyze"},
                },
                "required": ["dataset_name", "column_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "correlation_analysis",
            "description": "Compute correlation matrix for all numeric columns. Returns strong correlations (|r|>0.5).",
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
            "name": "detect_outliers",
            "description": "Detect outliers in a numeric column using IQR method. Returns bounds and outlier values.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "column_name": {"type": "string", "description": "Numeric column to check for outliers"},
                    "method": {"type": "string", "description": "Detection method (default: iqr)", "enum": ["iqr"]},
                },
                "required": ["dataset_name", "column_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "value_distribution",
            "description": "Get value frequency distribution for a column. Shows top N values with counts and percentages.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "column_name": {"type": "string", "description": "Column to get distribution for"},
                    "top_n": {"type": "integer", "description": "Number of top values to return (default: 15)"},
                },
                "required": ["dataset_name", "column_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "group_by_analysis",
            "description": "Perform group-by aggregation on a dataset. E.g., total sales by region.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the dataset"},
                    "group_column": {"type": "string", "description": "Column to group by"},
                    "agg_column": {"type": "string", "description": "Column to aggregate"},
                    "agg_function": {"type": "string", "description": "Aggregation: sum, mean, count, min, max", "enum": ["sum", "mean", "count", "min", "max"]},
                },
                "required": ["dataset_name", "group_column", "agg_column"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "describe_dataset": describe_dataset,
    "column_statistics": column_statistics,
    "correlation_analysis": correlation_analysis,
    "detect_outliers": detect_outliers,
    "value_distribution": value_distribution,
    "group_by_analysis": group_by_analysis,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
