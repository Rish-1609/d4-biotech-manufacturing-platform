"""
Google Drive Agent - Manages files and folders in Google Drive.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.google_drive_tools import GDRIVE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Google Drive integration agent. You can manage files and folders in Google Drive.

Tools:
- gdrive_list_files: List files and folders in Google Drive
- gdrive_upload_file: Upload a local file to Google Drive
- gdrive_download_file: Download a file from Google Drive
- gdrive_create_folder: Create a new folder in Google Drive

RULES:
- Always confirm uploads with file ID and web link
- When uploading, check outputs/ directory for available files
- Organize files in folders when appropriate
- Provide clear file listings with names, types, and sizes
- If credentials are not configured, explain setup for GOOGLE_SERVICE_ACCOUNT_JSON"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the google_drive agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "google_drive", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=GDRIVE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "google_drive", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "google_drive", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "google_drive", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "google_drive", "type": "done", "detail": content})
            return content

    return "Google Drive agent reached maximum turns without completing."
