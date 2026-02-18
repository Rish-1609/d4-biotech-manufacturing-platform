"""
BigQuery Agent - Run SQL queries, explore datasets, and load data for analysis.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.bigquery_tools import BIGQUERY_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Google BigQuery agent. You can run SQL queries, explore datasets, and load data for analysis.

Tools:
- bq_list_datasets: List available BigQuery datasets
- bq_list_tables: List tables in a dataset
- bq_run_query: Run a SQL query against BigQuery
- bq_load_table: Load a BigQuery table into the data store for analysis

RULES:
- Use standard SQL syntax for BigQuery queries
- Always include LIMIT clauses to avoid excessive data retrieval
- Query results are loaded into the data store for further pipeline analysis
- Provide clear summaries with row counts and column descriptions
- If credentials are not configured, explain setup for GOOGLE_SERVICE_ACCOUNT_JSON, BIGQUERY_PROJECT"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the bigquery agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "bigquery", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=BIGQUERY_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "bigquery", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "bigquery", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "bigquery", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "bigquery", "type": "done", "detail": content})
            return content

    return "BigQuery agent reached maximum turns without completing."
