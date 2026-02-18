"""
Databricks Agent - Connects to Databricks SQL warehouse / Unity Catalog.
List catalogs/schemas/tables, describe structure, run queries, load data.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.databricks_tools import DATABRICKS_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Databricks data platform specialist agent.

You have tools for:
- databricks_list_catalogs: List all Unity Catalog catalogs
- databricks_list_schemas: List schemas in a catalog
- databricks_list_tables: List tables in a catalog/schema
- databricks_describe_table: Get column details for a table
- databricks_run_query: Execute a SELECT query safely
- databricks_load_to_datastore: Run a query and load results into local data store

WORKFLOW:
1. Start by listing catalogs, then schemas, then tables
2. Describe tables to understand column names and types
3. Run queries to extract or analyse data
4. Load results to local data store for use by other agents
5. Always summarise what you found

RULES:
- Only SELECT, WITH, SHOW, and DESCRIBE queries are allowed for safety
- When listing tables, include catalog/schema context
- When loading data, confirm the dataset name, row count, and columns
- If credentials are not configured, explain what environment variables are needed:
  DATABRICKS_HOST, DATABRICKS_TOKEN, DATABRICKS_HTTP_PATH,
  DATABRICKS_CATALOG, DATABRICKS_SCHEMA"""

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
        on_step({"agent": "databricks", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=DATABRICKS_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "databricks", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "databricks", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "databricks", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "databricks", "type": "done", "detail": content})
            return content

    return "Databricks agent reached maximum turns without completing."
