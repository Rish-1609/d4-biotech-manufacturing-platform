"""
Google Sheets Agent - Reads from and writes to Google Sheets spreadsheets.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.google_sheets_tools import GSHEETS_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Google Sheets integration agent. You can read from and write to Google Sheets spreadsheets.

Tools:
- gsheets_read_sheet: Read data from a Google Sheets range (also loads into data store for analysis)
- gsheets_write_sheet: Write data to a Google Sheets range
- gsheets_create_sheet: Create a new Google Sheets spreadsheet
- gsheets_list_sheets: List worksheets in a spreadsheet

RULES:
- Use A1 notation for ranges (e.g., Sheet1!A1:D100)
- Reading data also loads it into the data store for pipeline analysis
- When writing, ensure data format matches the target range
- Always confirm operations with sheet URL and range
- If credentials are not configured, explain setup for GOOGLE_SERVICE_ACCOUNT_JSON"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the google_sheets agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "google_sheets", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=GSHEETS_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "google_sheets", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "google_sheets", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "google_sheets", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "google_sheets", "type": "done", "detail": content})
            return content

    return "Google Sheets agent reached maximum turns without completing."
