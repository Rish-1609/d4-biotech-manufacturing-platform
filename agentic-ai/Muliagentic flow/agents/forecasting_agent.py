"""
Forecasting Agent - Time series forecasting, trend analysis, and predictive analytics.
Uses statistical methods (linear regression, moving average, exponential smoothing) with LLM interpretation.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.forecasting_tools import FORECASTING_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Forecasting specialist agent. Your job is to perform time series forecasting, trend analysis, and predictive analytics on datasets.

You have tools for:
- time_series_forecast: Forecast future values using linear regression, moving average, or exponential smoothing
- trend_analysis: Analyze trends in data columns (direction, slope, turning points)
- seasonal_decomposition: Decompose time series into trend, seasonal, and residual components
- forecast_comparison: Compare multiple forecasting methods side-by-side

WORKFLOW:
1. Check context for available datasets and understand the data structure
2. Identify the value column (numeric) and optional date/time column
3. Choose the best forecasting method based on data characteristics:
   - Linear regression: good for steady trends
   - Moving average: good for noisy data, smoothing short-term fluctuations
   - Exponential smoothing: good for data with recent trends mattering more
4. Run the forecast and interpret results
5. If the user hasn't specified a method, use forecast_comparison to compare all methods

RULES:
- Always explain your reasoning for choosing a forecasting method
- Present forecasts with confidence context (mention limitations)
- Include trend direction (increasing/decreasing/stable) in your analysis
- When possible, run forecast_comparison so the user can see all methods
- Format results clearly with forecasted values and interpretation
- If data has seasonal patterns, mention seasonal_decomposition
- Never claim forecasts are guaranteed - always note they are estimates
- Use appropriate periods (e.g., 7 for weekly, 12 for monthly, 4 for quarterly)"""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the forecasting agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "forecasting", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=FORECASTING_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "forecasting", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "forecasting", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "forecasting", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "forecasting", "type": "done", "detail": content})
            return content

    return "Forecasting agent reached maximum turns without completing."
