"""
Tool definitions for the Data Visualization agent.
Uses the Reflection pattern: LLM generates matplotlib code -> execute -> reflect -> improve.
"""

import os
import json
import re
import traceback
import pandas as pd
import data_store

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")


def execute_chart_code(code: str, dataset_name: str, output_filename: str) -> str:
    """Execute matplotlib code against a dataset and save the chart to outputs/."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        os.makedirs(OUTPUT_DIR, exist_ok=True)
        output_path = os.path.join(OUTPUT_DIR, output_filename)

        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        # Build execution namespace
        exec_globals = {
            "pd": pd,
            "plt": plt,
            "df": df,
            "output_path": output_path,
            "__builtins__": __builtins__,
        }

        # Ensure code saves figure
        if "savefig" not in code:
            code += f"\nplt.savefig(r'{output_path}', dpi=150, bbox_inches='tight')\nplt.close()"

        exec(code, exec_globals)
        plt.close("all")

        if os.path.exists(output_path):
            return json.dumps({
                "status": "success",
                "output_file": output_filename,
                "output_path": output_path,
                "web_path": f"/outputs/{output_filename}",
            })
        else:
            return json.dumps({"status": "error", "error": "Chart file was not created."})

    except Exception as e:
        return json.dumps({"status": "error", "error": str(e), "traceback": traceback.format_exc()})


def list_datasets_for_viz() -> str:
    """List available datasets with their columns for visualization planning."""
    datasets = data_store.list_datasets()
    enriched = []
    for ds in datasets:
        df = data_store.get_dataset(ds["name"])
        if df is not None:
            numeric_cols = list(df.select_dtypes(include=["number"]).columns)
            cat_cols = list(df.select_dtypes(include=["object", "category"]).columns)
            date_cols = list(df.select_dtypes(include=["datetime"]).columns)
            enriched.append({
                **ds,
                "numeric_columns": numeric_cols,
                "categorical_columns": cat_cols,
                "date_columns": date_cols,
            })
    return json.dumps({"datasets": enriched}, default=str)


# ----- OpenAI Tool Definitions -----

VISUALIZATION_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "execute_chart_code",
            "description": "Execute matplotlib/pandas Python code to create a chart. The code has access to 'df' (the dataset), 'plt' (matplotlib.pyplot), 'pd' (pandas), and 'output_path'. Must call plt.savefig(output_path).",
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {"type": "string", "description": "Python code using matplotlib to create a chart. Use df for data, plt for plotting."},
                    "dataset_name": {"type": "string", "description": "Name of the dataset to visualize"},
                    "output_filename": {"type": "string", "description": "Filename for the output image (e.g., chart_sales.png)"},
                },
                "required": ["code", "dataset_name", "output_filename"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_datasets_for_viz",
            "description": "List available datasets with column types (numeric, categorical, date) for visualization planning.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]

_TOOL_FN_MAP = {
    "execute_chart_code": execute_chart_code,
    "list_datasets_for_viz": list_datasets_for_viz,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
