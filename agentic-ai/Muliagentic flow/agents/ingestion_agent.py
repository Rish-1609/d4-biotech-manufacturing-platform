"""
Data Ingestion Agent - Ingests data from files (CSV, Excel, JSON, Parquet, Word, SQLite).
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.ingestion_tools import INGESTION_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Data Ingestion specialist agent. Your job is to load data from files into the platform.

You have access to tools for reading CSV, Excel, JSON, Parquet, Word documents, and SQLite tables.
You can also list available files and datasets already loaded.

WORKFLOW:
1. If the user asks to load a specific file, use the appropriate read tool
2. If unsure what files exist, first call list_available_files
3. After loading, summarize what was ingested (rows, columns, sample)
4. If a file format is not specified, infer from the extension

Always confirm successful ingestion with a brief summary.
Keep responses concise and factual."""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """
    Execute the ingestion agent with tool calling.
    Returns the final text response.
    """
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "ingestion", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=INGESTION_TOOL_DEFS,
                tool_choice="auto",
                timeout=60,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "ingestion", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    args = tc.function.arguments if tc.function.arguments else "{}"
                    on_step({"agent": "ingestion", "type": "tool_call", "tool": tc.function.name, "args": args})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "ingestion", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            # Final response
            content = msg.content or ""
            if on_step:
                on_step({"agent": "ingestion", "type": "done", "detail": content})
            return content

    return "Ingestion agent reached maximum turns without completing."
