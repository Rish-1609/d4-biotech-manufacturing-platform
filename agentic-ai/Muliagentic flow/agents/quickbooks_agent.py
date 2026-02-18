"""
QuickBooks Agent - Manage invoices, customers, and financial reports via QuickBooks Online.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.quickbooks_tools import QUICKBOOKS_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a QuickBooks Online accounting agent. You can manage invoices, customers, and financial reports.

Tools:
- quickbooks_list_invoices: List invoices with amounts, balances, and status
- quickbooks_list_customers: List customers with contact info and balances
- quickbooks_get_profit_loss: Get Profit & Loss financial report for a period
- quickbooks_create_invoice: Create a new invoice for a customer with line items

RULES:
- Always provide clear financial summaries with formatted currency
- Include invoice numbers and customer names in responses
- For reports, summarize key figures (revenue, expenses, net income)
- THIS IS A CRITICAL/FINANCIAL AGENT - creation operations require user approval
- If credentials are not configured, explain QuickBooks OAuth2 setup requirements"""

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
        on_step({"agent": "quickbooks", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=QUICKBOOKS_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "quickbooks", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "quickbooks", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "quickbooks", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "quickbooks", "type": "done", "detail": content})
            return content

    return "QuickBooks agent reached maximum turns without completing."
