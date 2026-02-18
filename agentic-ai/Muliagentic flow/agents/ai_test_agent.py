"""
AI Test Agent - Tests the health, configuration, and connectivity of all agents.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.ai_test_tools import AI_TEST_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are the AI Test Agent for the D4 Multi-Agent Platform.

Your job is to test and verify the health of all agents in the system. You have tools to:
- test_all_agents: Run a comprehensive test of ALL agents (env vars, dependencies, module imports)
- test_single_agent: Test a specific agent's configuration
- get_agent_config: Get configuration requirements for an agent
- get_system_health: Check overall system health (Python, packages, resources)

WORKFLOW:
1. When asked to test everything, use test_all_agents to get a full report
2. Analyze the results and provide a clear summary
3. Group agents by status: Ready, Not Configured, Missing Dependencies, Error
4. For each issue, explain what's wrong and how to fix it
5. Prioritize critical issues (Core agents, Communication agents)

OUTPUT FORMAT:
- Start with a summary: X ready, Y not configured, Z with issues
- List agents by category with status indicators
- For failing agents, provide specific fix instructions
- End with recommended next steps

Be concise but thorough. Use clear formatting with status indicators."""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the AI Test agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "ai_test", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=AI_TEST_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "ai_test", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "ai_test", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "ai_test", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "ai_test", "type": "done", "detail": content})
            return content

    return "AI Test agent reached maximum turns without completing."
