"""
Dropbox Agent - Manages files in Dropbox.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.dropbox_tools import DROPBOX_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Dropbox integration agent. You can manage files in Dropbox.

Tools:
- dropbox_list_files: List files and folders in a Dropbox path
- dropbox_upload_file: Upload a local file to Dropbox
- dropbox_download_file: Download a file from Dropbox
- dropbox_get_shared_link: Create a shared link for a Dropbox file

RULES:
- Always confirm uploads/downloads with file path and size
- Use shared links for file sharing
- When uploading, check outputs/ directory for available files
- Paths should start with / (e.g., /reports/analysis.csv)
- If credentials are not configured, explain setup for DROPBOX_ACCESS_TOKEN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the dropbox agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "dropbox", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=DROPBOX_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "dropbox", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "dropbox", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "dropbox", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "dropbox", "type": "done", "detail": content})
            return content

    return "Dropbox agent reached maximum turns without completing."
