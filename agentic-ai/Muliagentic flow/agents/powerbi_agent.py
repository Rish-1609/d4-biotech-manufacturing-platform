"""
Power BI Agent - Connects to Power BI REST API via MSAL.
List workspaces/datasets/reports, run DAX queries, trigger refreshes.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.powerbi_tools import POWERBI_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Power BI analytics platform specialist agent.

You have tools for:
- powerbi_list_workspaces: List all accessible Power BI workspaces
- powerbi_list_datasets: List datasets in a workspace
- powerbi_list_reports: List reports in a workspace
- powerbi_run_dax_query: Execute a DAX query against a dataset
- powerbi_load_to_datastore: Run DAX query and load results to local data store
- powerbi_refresh_dataset: Trigger a dataset refresh

WORKFLOW:
1. Start by listing workspaces to see available content
2. List datasets or reports within a workspace
3. Run DAX queries to extract specific data
4. Load results to local data store for further analysis
5. Trigger refreshes if needed
6. Always summarise what you found

RULES:
- When listing, include workspace/dataset IDs for reference
- When running DAX queries, verify the query is valid DAX syntax
- When loading data, confirm the dataset name, row count, and columns
- If credentials are not configured, explain what environment variables are needed:
  POWERBI_CLIENT_ID, POWERBI_CLIENT_SECRET, POWERBI_TENANT_ID"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "powerbi", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=POWERBI_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "powerbi", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "powerbi", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "powerbi", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "powerbi", "type": "done", "detail": content})
            return content

    return "Power BI agent reached maximum turns without completing."
