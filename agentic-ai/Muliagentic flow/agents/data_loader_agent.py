"""
Data Loader Agent — Specialist for loading data from the D4 system database
and writing/appending data back to the database. Bridges uploaded datasets
with the application's MySQL database.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.data_loader_tools import DATA_LOADER_TOOL_DEFS, call_tool

load_dotenv()
_client = OpenAI()

MAX_TURNS = 10

SYSTEM_PROMPT = """You are the Data Loader agent for the D4 Manufacturing platform.

Your capabilities:
1. LIST available database tables in the system (customers, suppliers, inventory, production orders, finance, etc.)
2. FETCH data from any database table and load it as a dataset for analysis
3. WRITE data to database tables (insert new records)
4. IMPORT uploaded datasets (CSV/Excel) into database tables

WORKFLOW:
- When user wants to see available data: call list_database_tables
- When user wants to load specific data: call fetch_table_data with the table name
- When user wants to import/append data to the database: use write_to_database or write_dataset_to_database
- Always confirm what was loaded/written with row counts and column info

IMPORTANT:
- Always list tables first if user is unsure what data is available
- When writing to database, validate data structure matches the table schema
- Report the dataset name assigned after loading (format: db_<table_name>)
- If loading fails, provide clear error message and suggest alternatives
"""


def run(instruction: str, model: str = "gpt-4.1-mini",
        on_step=None, context: str = "") -> str:
    """Run the Data Loader agent."""

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
    ]
    if context:
        messages.append({"role": "system", "content": f"Context from prior steps:\n{context}"})
    messages.append({"role": "user", "content": instruction})

    if on_step:
        on_step({"agent": "data_loader", "type": "start",
                 "detail": instruction[:120]})

    for turn in range(MAX_TURNS):
        resp = _client.chat.completions.create(
            model=model,
            messages=messages,
            tools=DATA_LOADER_TOOL_DEFS,
            temperature=0.1,
            timeout=60,
        )
        choice = resp.choices[0]

        # If the model wants to call tools
        if choice.finish_reason == "tool_calls" or (choice.message.tool_calls):
            messages.append(choice.message)
            for tc in choice.message.tool_calls:
                fn_name = tc.function.name
                fn_args = json.loads(tc.function.arguments) if tc.function.arguments else {}

                if on_step:
                    on_step({
                        "agent": "data_loader",
                        "type": "tool_call",
                        "tool": fn_name,
                        "args": json.dumps(fn_args),
                    })

                result = call_tool(fn_name, fn_args)

                if on_step:
                    on_step({
                        "agent": "data_loader",
                        "type": "tool_result",
                        "tool": fn_name,
                        "result": result[:500],
                    })

                messages.append({
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "content": result,
                })
            continue

        # Final text response
        final = choice.message.content or ""
        if on_step:
            on_step({"agent": "data_loader", "type": "done",
                     "detail": final[:200]})
        return final

    return "Data loader agent reached maximum turns without completing."
