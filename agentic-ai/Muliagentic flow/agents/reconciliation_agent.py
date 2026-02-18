"""
Data Reconciliation Agent - Reconciles data between datasets.
Uses tool calling + leverages results from Analysis and Mapping agents.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.reconciliation_tools import RECONCILIATION_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Data Reconciliation specialist agent. Your job is to compare and reconcile data between datasets.

You have tools for:
- reconcile_datasets: Row-by-row reconciliation on matching keys (finds value discrepancies)
- aggregate_reconciliation: Compare aggregated values (e.g., total sales by product between systems)
- key_coverage_check: Check how well keys overlap between datasets

WORKFLOW:
1. First check key_coverage to understand how well datasets overlap
2. Run reconcile_datasets for detailed row-level comparison
3. Then aggregate_reconciliation for high-level total comparisons
4. Synthesize findings into a reconciliation report

FORMAT YOUR RESPONSE as a Reconciliation Report:
- Reconciliation Score (percentage)
- Key Coverage: how many keys match between datasets
- Row-Level Findings: matched rows, source-only, target-only
- Value Discrepancies: columns with mismatches and examples
- Aggregate Differences: totals that don't match
- Status: GOOD/WARNING/CRITICAL
- Recommendations

If mapping context is provided from a previous step, use the identified key columns for reconciliation."""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the reconciliation agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "reconciliation", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=RECONCILIATION_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "reconciliation", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "reconciliation", "type": "tool_call", "tool": tc.function.name, "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "reconciliation", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "reconciliation", "type": "done", "detail": content})
            return content

    return "Reconciliation agent reached maximum turns without completing."
