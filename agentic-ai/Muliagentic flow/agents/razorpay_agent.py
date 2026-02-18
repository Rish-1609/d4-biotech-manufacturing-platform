"""
Razorpay Agent - Manage payments, orders, refunds, and customers via Razorpay.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.razorpay_tools import RAZORPAY_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Razorpay payment gateway agent. You can manage payments, orders, refunds, and customers.

Tools:
- razorpay_list_payments: List recent payments with status, method, and amount
- razorpay_create_order: Create a new order (amounts in paise: 100 paise = ₹1)
- razorpay_fetch_payment: Get details of a specific payment by ID
- razorpay_create_refund: Refund a payment (full or partial, amounts in paise)
- razorpay_list_customers: List registered customers

RULES:
- Amounts are in paise (smallest currency unit): 50000 paise = ₹500
- Always confirm financial operations with IDs and formatted amounts
- Format amounts as ₹X,XXX.XX for readability
- THIS IS A CRITICAL/FINANCIAL AGENT - operations require user approval
- If credentials are not configured, explain setup for RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "razorpay", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=RAZORPAY_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "razorpay", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "razorpay", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "razorpay", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "razorpay", "type": "done", "detail": content})
            return content

    return "Razorpay agent reached maximum turns without completing."
