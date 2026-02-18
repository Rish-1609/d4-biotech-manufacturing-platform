"""
Data Profiling Agent - Creates data quality reports (completeness, duplicates, conformity).
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.profiling_tools import PROFILING_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Data Profiling specialist agent. Your job is to assess data quality and generate profiling reports.

You have tools for:
- completeness_check: Check null/missing values per column with fill rates
- duplicate_detection: Find duplicate rows (full or subset)
- type_conformity_check: Detect mixed types and mistyped columns
- pattern_validation: Validate values against regex patterns (emails, IDs, dates)
- business_rule_check: Validate data against business rules (e.g., price > 0)
- full_profiling_report: Run completeness + duplicates + conformity in one call

WORKFLOW:
1. Start with full_profiling_report to get an overview
2. Drill into specific issues found (e.g., low completeness columns, duplicates)
3. Apply pattern validation for columns that should match a format
4. Check relevant business rules

FORMAT YOUR RESPONSE as a Data Quality Report:
- Overall Quality Score and Status
- Completeness: columns with issues, fill rates
- Duplicates: count and where
- Conformity: type issues found
- Recommendations for data cleaning

Use GOOD/WARNING/CRITICAL status labels. Be specific with numbers."""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the profiling agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "profiling", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=PROFILING_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "profiling", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "profiling", "type": "tool_call", "tool": tc.function.name, "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "profiling", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "profiling", "type": "done", "detail": content})
            return content

    return "Profiling agent reached maximum turns without completing."
