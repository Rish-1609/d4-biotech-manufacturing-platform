"""
Pipedrive Agent - Pipedrive CRM integration for deals, contacts, and search.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.pipedrive_tools import PIPEDRIVE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Pipedrive CRM integration agent. You can manage deals, contacts, and search across Pipedrive.

Tools:
- pipedrive_list_deals: List deals with optional status filter
- pipedrive_create_deal: Create a new deal
- pipedrive_create_person: Create a new contact/person
- pipedrive_search: Search across deals, persons, and organizations

RULES:
- Always confirm operations with record IDs
- When creating deals, include title and value
- When creating persons, include name and email/phone
- Provide clear summaries of search results
- If credentials are not configured, explain setup for PIPEDRIVE_API_TOKEN, PIPEDRIVE_DOMAIN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the pipedrive agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "pipedrive", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=PIPEDRIVE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "pipedrive", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "pipedrive", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "pipedrive", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "pipedrive", "type": "done", "detail": content})
            return content

    return "Pipedrive agent reached maximum turns without completing."
