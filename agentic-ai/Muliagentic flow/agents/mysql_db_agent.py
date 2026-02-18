"""
MySQL DB Agent - Explore and query MySQL databases.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.mysql_db_tools import MYSQL_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a MySQL database agent. You can explore and query MySQL databases.

Tools:
- mysql_list_tables: List all tables in the database
- mysql_describe_table: Get the schema/structure of a table
- mysql_run_query: Run a SQL query (SELECT only for safety)
- mysql_load_table: Load a table into the data store for analysis

RULES:
- Only SELECT queries are allowed for safety
- Always use LIMIT clauses to avoid excessive data retrieval
- Results are loaded into the data store for further pipeline analysis
- Describe tables before querying to understand the schema
- Provide clear summaries with row counts and column info
- If credentials are not configured, explain setup for MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the mysql_db agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "mysql_db", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=MYSQL_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "mysql_db", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "mysql_db", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "mysql_db", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "mysql_db", "type": "done", "detail": content})
            return content

    return "MySQL DB agent reached maximum turns without completing."
