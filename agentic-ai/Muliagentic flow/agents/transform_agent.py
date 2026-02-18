"""
Transform Agent — Specialist for inspecting database table schemas
and transforming datasets so they match the target schema before writing.
Resolves schema mismatch errors during data import.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.transform_tools import TRANSFORM_TOOL_DEFS, call_tool

load_dotenv()
_client = OpenAI()

MAX_TURNS = 12

SYSTEM_PROMPT = """You are the Transform agent for the D4 Manufacturing platform.

Your job is to prepare datasets so they can be successfully written to database tables.
You solve schema mismatch errors — extra columns, missing columns, wrong types, renamed fields.

WORKFLOW:
1. First, call compare_dataset_to_schema to see what columns match, what's extra, what's missing, and any type mismatches.
2. If the dataset is NOT ready to write:
   a. Try auto_transform_for_table first — it handles most cases automatically (renames similar columns, drops extras, casts types).
   b. If auto-transform isn't enough, use transform_dataset to do fine-grained adjustments (rename specific columns, add defaults, cast types).
3. After transforming, call compare_dataset_to_schema again on the transformed dataset to confirm it's ready.
4. Report the transformed dataset name (usually '<original>_transformed') so the Data Loader can write it.

IMPORTANT RULES:
- Always compare BEFORE transforming.
- Always compare AFTER transforming to confirm readiness.
- If auto_transform_for_table succeeds and ready_to_write is true, you're done.
- The transformed dataset is stored with name '<original>_transformed'.
- DO NOT write to the database yourself. Just prepare the data. The Data Loader agent handles writing.
- If the data cannot be transformed to match (fundamentally incompatible), explain why clearly.
"""


def run(instruction: str, model: str = "gpt-4.1-mini",
        on_step=None, context: str = "") -> str:
    """Run the Transform agent."""

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
    ]
    if context:
        messages.append({"role": "system", "content": f"Context from prior steps:\n{context}"})
    messages.append({"role": "user", "content": instruction})

    if on_step:
        on_step({"agent": "transform", "type": "start",
                 "detail": instruction[:120]})

    for turn in range(MAX_TURNS):
        resp = _client.chat.completions.create(
            model=model,
            messages=messages,
            tools=TRANSFORM_TOOL_DEFS,
            temperature=0.1,
            timeout=60,
        )
        choice = resp.choices[0]

        # If the model wants to call tools
        if choice.finish_reason == "tool_calls" or (choice.message.tool_calls):
            messages.append(choice.message)
            for tc in choice.message.tool_calls:
                fn_name = tc.function.name
                fn_args = json.loads(tc.function.arguments) if tc.function.arguments else {}

                if on_step:
                    on_step({
                        "agent": "transform",
                        "type": "tool_call",
                        "tool": fn_name,
                        "args": json.dumps(fn_args),
                    })

                result = call_tool(fn_name, fn_args)

                if on_step:
                    on_step({
                        "agent": "transform",
                        "type": "tool_result",
                        "tool": fn_name,
                        "result": result[:500],
                    })

                messages.append({
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "content": result,
                })
            continue

        # Model returned a final text response
        final = choice.message.content or ""
        if on_step:
            on_step({"agent": "transform", "type": "done", "detail": final[:200]})
        return final

    return "Transform agent reached maximum turns without completing."
