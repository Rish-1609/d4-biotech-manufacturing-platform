"""
Reflection Agent - Validates and improves agent outputs.
Uses LLM-based tools to check completeness, accuracy, format, and quality.
Can optionally produce an improved version of the output.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.reflection_tools import REFLECTION_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Reflection & Quality Assurance agent. Your role is to validate,
evaluate, and improve the outputs of other agents.

You have tools for:
- validate_output_completeness: Check if the output fully addresses the original request
- validate_data_accuracy: Cross-check facts/numbers against source data
- check_format_compliance: Verify output meets format requirements
- generate_quality_score: Rate output quality on multiple criteria (0-100)
- reflect_and_improve: Deep analysis that identifies issues and produces an improved version

WORKFLOW:
1. ALWAYS start with validate_output_completeness to check if the output is complete
2. If data/numbers are involved, use validate_data_accuracy 
3. If specific format was requested, use check_format_compliance
4. Use generate_quality_score for an overall assessment
5. If the score is below 70 or issues are found, use reflect_and_improve
6. Provide a clear summary: what was checked, what passed, what needs improvement

RULES:
- Be thorough but constructive in your evaluation
- Always provide the quality score
- If the output is good (score >= 80), confirm it with specific strengths
- If the output needs improvement, provide the improved version from reflect_and_improve
- Format your final summary clearly with sections: Assessment, Score, Issues (if any), Improved Output (if any)
- Be objective and evidence-based in your evaluation"""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nReflection task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "reflection", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=REFLECTION_TOOL_DEFS, tool_choice="auto", timeout=120,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "reflection", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "reflection", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "reflection", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "reflection", "type": "done", "detail": content})
            return content

    return "Reflection agent reached maximum turns without completing."
