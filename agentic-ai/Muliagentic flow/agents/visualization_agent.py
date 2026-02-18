"""
Data Visualization Agent - Creates charts from data using Reflection pattern.
Step 1: LLM generates matplotlib code
Step 2: Execute code to render chart
Step 3: LLM reflects on chart (if V1 fails or could be improved)
Step 4: Execute improved code (V2)
"""

import os
import json
import re
import base64
from openai import OpenAI
from dotenv import load_dotenv
import data_store
from tools.visualization_tools import execute_chart_code, list_datasets_for_viz, VISUALIZATION_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")

SYSTEM_PROMPT = """You are a Data Visualization specialist agent. You create charts using matplotlib/pandas.

You have tools:
- execute_chart_code: Run matplotlib code to create a chart. The code has 'df' (dataset), 'plt', 'pd', 'output_path' available.
- list_datasets_for_viz: See available datasets and their column types.

WORKFLOW:
1. First understand what visualization is needed
2. Use list_datasets_for_viz if needed to see available data
3. Write clean matplotlib code and call execute_chart_code
4. The code MUST call plt.savefig(output_path, dpi=150, bbox_inches='tight') and plt.close()

CODE REQUIREMENTS:
- Use plt.figure(figsize=(10, 6)) for a good size
- Add proper title, axis labels, and legend
- Use a clean style: plt.style.use('seaborn-v0_8-whitegrid') or similar
- Handle NaN values with .dropna() before plotting
- For categorical data, limit to top 10-15 values
- Use plt.tight_layout() before savefig
- Always close the figure with plt.close()

If execution fails, analyze the error and write corrected code.
After successful chart creation, describe what the chart shows."""

MAX_TURNS = 8


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the visualization agent using tool calling with reflective improvement."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "visualization", "type": "start", "detail": instruction})

    chart_path = None

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=VISUALIZATION_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "visualization", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "visualization", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                # Track chart output
                try:
                    result_data = json.loads(result)
                    if result_data.get("status") == "success" and "web_path" in result_data:
                        chart_path = result_data["web_path"]
                except (json.JSONDecodeError, AttributeError):
                    pass

                if on_step:
                    step_data = {"agent": "visualization", "type": "tool_result", "tool": tc.function.name, "result": result}
                    if chart_path:
                        step_data["chart_path"] = chart_path
                    on_step(step_data)
        else:
            content = msg.content or ""
            if chart_path:
                content += f"\n\n![Chart]({chart_path})"
            if on_step:
                on_step({"agent": "visualization", "type": "done", "detail": content, "chart_path": chart_path})
            return content

    return "Visualization agent reached maximum turns without completing."
