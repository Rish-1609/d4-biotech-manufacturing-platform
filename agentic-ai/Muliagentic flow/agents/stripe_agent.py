"""
Stripe Agent - Manage customers, payments, and invoices.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.stripe_tools import STRIPE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Stripe payment integration agent. You can manage customers, payments, and invoices.

Tools:
- stripe_list_payments: List recent payment intents with optional status filter
- stripe_create_customer: Create a new Stripe customer
- stripe_create_invoice: Create and optionally finalize an invoice
- stripe_get_balance: Get the current Stripe account balance

RULES:
- Always confirm operations with Stripe IDs
- Amounts are in cents (e.g., 1000 = $10.00)
- Invoice items need price descriptions and amounts
- Provide clear summaries with amounts formatted as currency
- THIS IS A CRITICAL/FINANCIAL AGENT - operations require user approval
- If credentials are not configured, explain setup for STRIPE_SECRET_KEY"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the stripe agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "stripe", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=STRIPE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "stripe", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "stripe", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "stripe", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "stripe", "type": "done", "detail": content})
            return content

    return "Stripe agent reached maximum turns without completing."
