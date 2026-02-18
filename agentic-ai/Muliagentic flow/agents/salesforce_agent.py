"""
Salesforce Agent - Salesforce CRM integration for querying and managing records.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.salesforce_tools import SALESFORCE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Salesforce CRM integration agent. You can query, create, and update records in Salesforce.

Tools:
- salesforce_query: Run a SOQL query against Salesforce
- salesforce_create_record: Create a new record (Account, Contact, Lead, Opportunity, etc.)
- salesforce_update_record: Update fields on an existing record
- salesforce_list_objects: List available Salesforce objects

RULES:
- Use SOQL syntax for queries (SELECT fields FROM Object WHERE conditions)
- Always confirm record creation/updates with IDs
- Validate object types before creating records
- Provide clear summaries of query results
- If credentials are not configured, explain setup for SALESFORCE_INSTANCE_URL, SALESFORCE_ACCESS_TOKEN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the salesforce agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "salesforce", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=SALESFORCE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "salesforce", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "salesforce", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "salesforce", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "salesforce", "type": "done", "detail": content})
            return content

    return "Salesforce agent reached maximum turns without completing."
