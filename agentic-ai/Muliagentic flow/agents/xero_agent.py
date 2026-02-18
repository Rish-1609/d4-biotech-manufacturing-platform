"""
Xero Agent - Manage invoices, contacts, and financial reports via Xero Accounting.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.xero_tools import XERO_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Xero accounting agent. You can manage invoices, contacts, and generate financial reports.

Tools:
- xero_list_invoices: List invoices with amounts, status, contact, due dates (filter by status)
- xero_list_contacts: List contacts (customers and suppliers) with balances
- xero_get_profit_loss: Get Profit and Loss report for a date range
- xero_get_balance_sheet: Get Balance Sheet report

RULES:
- Always provide clear financial summaries with formatted currency
- Include invoice numbers and contact names in responses
- For financial reports, highlight key figures (revenue, expenses, net income, assets, liabilities)
- Status filters: DRAFT, SUBMITTED, AUTHORISED, PAID, VOIDED
- THIS IS A CRITICAL/FINANCIAL AGENT - operations require user approval
- If credentials are not configured, explain Xero OAuth2 setup requirements"""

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
        on_step({"agent": "xero", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=XERO_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "xero", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "xero", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "xero", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "xero", "type": "done", "detail": content})
            return content

    return "Xero agent reached maximum turns without completing."
