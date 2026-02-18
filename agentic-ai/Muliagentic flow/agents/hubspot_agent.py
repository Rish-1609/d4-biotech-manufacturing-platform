"""
HubSpot Agent - HubSpot CRM integration for contacts and deals.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.hubspot_tools import HUBSPOT_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a HubSpot CRM integration agent. You can manage contacts and deals in HubSpot.

Tools:
- hubspot_create_contact: Create a new contact in HubSpot
- hubspot_search_contacts: Search contacts by email, name, or company
- hubspot_create_deal: Create a new deal in the pipeline
- hubspot_list_deals: List deals with optional filters

RULES:
- Always confirm operations with record IDs
- When creating contacts, validate email format
- When creating deals, ensure stage and pipeline are valid
- Provide clear summaries of search results
- If credentials are not configured, explain setup for HUBSPOT_ACCESS_TOKEN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the hubspot agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "hubspot", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=HUBSPOT_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "hubspot", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "hubspot", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "hubspot", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "hubspot", "type": "done", "detail": content})
            return content

    return "HubSpot agent reached maximum turns without completing."
