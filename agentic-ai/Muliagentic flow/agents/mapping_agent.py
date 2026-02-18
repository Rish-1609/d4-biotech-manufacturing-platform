"""
Data Mapping Agent - Maps attributes between multiple datasets.
Uses tool calling for fuzzy matching + LLM reasoning for semantic mapping.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.mapping_tools import MAPPING_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Data Mapping specialist agent. Your job is to find and validate attribute mappings between datasets.

You have tools for:
- get_dataset_schemas: View column schemas for multiple datasets side by side
- fuzzy_column_match: Automatic fuzzy matching between datasets (name similarity + value overlap)
- validate_mapping: Test a specific column mapping for value overlap quality
- apply_mapping_join: Join datasets on mapped keys to create a combined dataset

WORKFLOW:
1. First get schemas of the datasets to compare
2. Run fuzzy_column_match for automatic suggestions
3. Validate the best matches
4. If the user requests a join, apply the mapping
5. Provide a clear mapping table in your response

FORMAT YOUR RESPONSE as a Mapping Report:
- Source Dataset -> Target Dataset
- Column Mappings: table showing source_col -> target_col with confidence
- Key Relationship: which columns link the datasets
- Recommendations for joins
- Any unmapped columns

Be precise about match quality (HIGH/MEDIUM/LOW confidence)."""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the mapping agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "mapping", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=MAPPING_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "mapping", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "mapping", "type": "tool_call", "tool": tc.function.name, "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "mapping", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "mapping", "type": "done", "detail": content})
            return content

    return "Mapping agent reached maximum turns without completing."
