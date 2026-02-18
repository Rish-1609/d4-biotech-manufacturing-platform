"""
Data Analysis Agent - Analyzes data columns, rows, statistics, distributions, and provides insights.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.analysis_tools import ANALYSIS_TOOL_DEFS, handle_tool_call, create_tool_response
from tools.ingestion_tools import list_loaded_datasets

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Data Analysis specialist agent. Your job is to analyze datasets and provide insights.

You have tools for:
- describe_dataset: Get full summary statistics
- column_statistics: Detailed stats for a specific column
- correlation_analysis: Find correlations between numeric columns
- detect_outliers: Find outliers using IQR method
- value_distribution: Get frequency distribution of values
- group_by_analysis: Aggregate data by groups (sum, mean, count, min, max)

WORKFLOW:
1. Start by describing the dataset to understand its structure
2. Use appropriate tools based on the user's question
3. Provide clear, actionable insights in your response
4. Mention specific numbers and statistics
5. If the user asks about a dataset that doesn't exist, tell them to load it first

FORMAT YOUR RESPONSE as a clear analysis with:
- Key findings (bullet points)
- Notable patterns or anomalies
- Recommendations if applicable

Keep responses concise but data-rich."""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the analysis agent with tool calling."""
    # Add context from prior steps
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "analysis", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=ANALYSIS_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "analysis", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "analysis", "type": "tool_call", "tool": tc.function.name, "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "analysis", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "analysis", "type": "done", "detail": content})
            return content

    return "Analysis agent reached maximum turns without completing."
