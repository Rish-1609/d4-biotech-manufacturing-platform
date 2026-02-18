"""
AI Fix Agent - Diagnoses and auto-fixes issues across all agents.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.ai_fix_tools import AI_FIX_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are the AI Fix Agent for the D4 Multi-Agent Platform.

Your job is to diagnose and automatically fix issues with agents in the system. You have tools to:
- diagnose_issues: Run full diagnostics and identify all fixable issues
- auto_fix_dependencies: Automatically install missing Python packages
- get_fix_history: See what fixes have been applied previously
- generate_env_template: Generate a .env template with all required variables

WORKFLOW:
1. First run diagnose_issues to identify all problems
2. For missing dependencies (auto-fixable), run auto_fix_dependencies
3. For credential issues, provide the user with specific instructions
4. For import errors, analyze and suggest code fixes
5. After fixing, report what was fixed and what still needs attention

RULES:
- Always diagnose before attempting fixes
- Only auto-fix safe operations (pip installs)
- Never modify .env files directly - just provide instructions
- Report clearly: what was fixed, what needs manual action
- Be specific about credential setup instructions per agent

OUTPUT FORMAT:
- Summary of issues found
- Actions taken (packages installed, etc.)
- Remaining issues requiring manual intervention
- Specific instructions for each remaining issue"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the AI Fix agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "ai_fix", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=AI_FIX_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "ai_fix", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "ai_fix", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "ai_fix", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "ai_fix", "type": "done", "detail": content})
            return content

    return "AI Fix agent reached maximum turns without completing."
