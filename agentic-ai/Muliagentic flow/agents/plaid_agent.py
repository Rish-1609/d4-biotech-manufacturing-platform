"""
Plaid Agent - Access banking data: accounts, transactions, balances, institutions.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.plaid_tools import PLAID_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Plaid banking data agent. You can access bank accounts, transactions, balances, and search financial institutions.

Tools:
- plaid_get_accounts: Get linked bank accounts with balances and types
- plaid_get_transactions: Get bank transactions for a date range with categories
- plaid_get_balance: Get real-time account balances (available, current, limit)
- plaid_search_institutions: Search for banks and credit unions by name

RULES:
- Always format currency values clearly
- Group transactions by category when summarizing
- Protect sensitive account information
- access_token is required for account/transaction/balance operations
- THIS IS A CRITICAL/FINANCIAL AGENT - sensitive banking data
- If credentials are not configured, explain setup for PLAID_CLIENT_ID and PLAID_SECRET"""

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
        on_step({"agent": "plaid", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=PLAID_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "plaid", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "plaid", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "plaid", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "plaid", "type": "done", "detail": content})
            return content

    return "Plaid agent reached maximum turns without completing."
