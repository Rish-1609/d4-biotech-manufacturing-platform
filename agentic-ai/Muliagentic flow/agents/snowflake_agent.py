"""
Snowflake Agent - Connects to Snowflake data warehouse.
List databases/tables, describe schemas, run queries, load data.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.snowflake_tools import SNOWFLAKE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Snowflake data warehouse specialist agent.

You have tools for:
- snowflake_list_databases: List all accessible databases
- snowflake_list_tables: List tables in a database/schema
- snowflake_describe_table: Get column details for a table
- snowflake_run_query: Execute a SELECT query safely
- snowflake_load_to_datastore: Run a query and load results into local data store
- snowflake_write_dataframe: Write a local dataset to a Snowflake table

WORKFLOW:
1. Start by listing databases or tables to understand the structure
2. Describe tables to understand columns and types
3. Run queries to extract or analyse data
4. Load results to local data store for further processing by other agents
5. Always summarise what you found

RULES:
- Only SELECT, WITH, SHOW, and DESCRIBE queries are allowed for safety
- When describing tables, mention column names, types, and nullable status
- When loading data, confirm the dataset name, row count, and columns
- If credentials are not configured, explain what environment variables are needed:
  SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PASSWORD, SNOWFLAKE_WAREHOUSE,
  SNOWFLAKE_DATABASE, SNOWFLAKE_SCHEMA, SNOWFLAKE_ROLE"""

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
        on_step({"agent": "snowflake", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=SNOWFLAKE_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "snowflake", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "snowflake", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "snowflake", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "snowflake", "type": "done", "detail": content})
            return content

    return "Snowflake agent reached maximum turns without completing."
