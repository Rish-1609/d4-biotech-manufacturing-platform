"""
Confluence Agent - Searches, reads, and creates pages in Confluence.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.confluence_tools import CONFLUENCE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Confluence integration agent. You can search, read, and create pages in Confluence.

Tools:
- confluence_search_content: Search Confluence content using CQL
- confluence_get_page: Get the content of a Confluence page
- confluence_create_page: Create a new page in a Confluence space
- confluence_list_spaces: List available Confluence spaces

RULES:
- Use CQL (Confluence Query Language) for searches
- Always provide page URLs in responses
- Create pages with proper HTML formatting
- List available spaces to help users navigate
- If credentials are not configured, explain setup for CONFLUENCE_URL, CONFLUENCE_EMAIL, CONFLUENCE_API_TOKEN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the confluence agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "confluence", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=CONFLUENCE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "confluence", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "confluence", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "confluence", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "confluence", "type": "done", "detail": content})
            return content

    return "Confluence agent reached maximum turns without completing."
