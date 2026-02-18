"""
Reinforcement Agent — Learns from user feedback, analyzes agent performance,
and provides improvement suggestions. Uses accumulated feedback to refine
the system's planning and execution quality over time.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.reinforcement_tools import REINFORCEMENT_TOOL_DEFS, call_tool

load_dotenv()
_client = OpenAI()

MAX_TURNS = 8

SYSTEM_PROMPT = """You are the Reinforcement Learning agent for the D4 Manufacturing platform.

Your role is to learn from user feedback and improve the system:

1. ANALYZE user feedback (ratings, comments) to identify what works and what doesn't
2. TRACK agent performance metrics (success rates, user satisfaction)
3. IDENTIFY patterns in successful vs unsuccessful interactions
4. GENERATE improvement suggestions for the planning agent
5. RECORD new feedback from user interactions

When asked about performance:
- Retrieve feedback summary and agent performance stats
- Highlight agents with high/low satisfaction rates
- Show recent user comments and preferences

When analyzing improvements:
- Generate specific, actionable suggestions
- Reference actual feedback data
- Suggest agent combinations that work well or poorly

When recording feedback:
- Confirm what was recorded
- Explain how this feedback will improve future interactions

Always be data-driven and reference actual metrics from the feedback store.
"""


def run(instruction: str, model: str = "gpt-4.1-mini",
        on_step=None, context: str = "") -> str:
    """Run the Reinforcement agent."""

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
    ]
    if context:
        messages.append({"role": "system", "content": f"Context from prior steps:\n{context}"})
    messages.append({"role": "user", "content": instruction})

    if on_step:
        on_step({"agent": "reinforcement", "type": "start",
                 "detail": instruction[:120]})

    for turn in range(MAX_TURNS):
        resp = _client.chat.completions.create(
            model=model,
            messages=messages,
            tools=REINFORCEMENT_TOOL_DEFS,
            temperature=0.2,
            timeout=60,
        )
        choice = resp.choices[0]

        if choice.finish_reason == "tool_calls" or (choice.message.tool_calls):
            messages.append(choice.message)
            for tc in choice.message.tool_calls:
                fn_name = tc.function.name
                fn_args = json.loads(tc.function.arguments) if tc.function.arguments else {}

                if on_step:
                    on_step({
                        "agent": "reinforcement",
                        "type": "tool_call",
                        "tool": fn_name,
                        "args": json.dumps(fn_args),
                    })

                result = call_tool(fn_name, fn_args)

                if on_step:
                    on_step({
                        "agent": "reinforcement",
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

        final = choice.message.content or ""
        if on_step:
            on_step({"agent": "reinforcement", "type": "done",
                     "detail": final[:200]})
        return final

    return "Reinforcement agent reached maximum turns."
