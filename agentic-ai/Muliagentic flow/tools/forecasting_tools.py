"""
Tool definitions for the Forecasting Agent.
Statistical time-series forecasting: moving average, linear regression,
exponential smoothing, seasonal decomposition. LLM interprets results.
"""

import json
import numpy as np
import pandas as pd
import data_store


def time_series_forecast(dataset_name: str, date_column: str, value_column: str,
                         periods: int = 10, method: str = "linear") -> str:
    """Forecast future values using statistical methods.
    Methods: linear, moving_average, exponential_smoothing"""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        if date_column not in df.columns or value_column not in df.columns:
            return json.dumps({"error": f"Column(s) not found. Available: {list(df.columns)}"})

        # Prepare time series
        ts = df[[date_column, value_column]].copy()
        ts[date_column] = pd.to_datetime(ts[date_column], errors="coerce")
        ts = ts.dropna().sort_values(date_column).reset_index(drop=True)
        ts[value_column] = pd.to_numeric(ts[value_column], errors="coerce")
        ts = ts.dropna()

        values = ts[value_column].values
        n = len(values)

        if n < 3:
            return json.dumps({"error": "Not enough data points for forecasting (need at least 3)."})

        # Infer frequency
        dates = ts[date_column].values
        if n >= 2:
            avg_gap = (pd.Timestamp(dates[-1]) - pd.Timestamp(dates[0])).days / max(n - 1, 1)
        else:
            avg_gap = 1

        forecast_values = []
        method_used = method.lower()

        if method_used == "linear":
            # Linear regression
            x = np.arange(n)
            coeffs = np.polyfit(x, values, 1)
            slope, intercept = coeffs
            for i in range(periods):
                forecast_values.append(round(slope * (n + i) + intercept, 2))

        elif method_used == "moving_average":
            # Simple moving average (window = min(5, n//2))
            window = min(5, max(2, n // 2))
            ma = float(np.mean(values[-window:]))
            forecast_values = [round(ma, 2)] * periods

        elif method_used == "exponential_smoothing":
            # Simple exponential smoothing (alpha=0.3)
            alpha = 0.3
            level = values[0]
            for v in values[1:]:
                level = alpha * v + (1 - alpha) * level
            for _ in range(periods):
                forecast_values.append(round(level, 2))

        else:
            return json.dumps({"error": f"Unknown method: {method}. Use: linear, moving_average, exponential_smoothing"})

        # Generate forecast dates
        last_date = pd.Timestamp(dates[-1])
        forecast_dates = [
            (last_date + pd.Timedelta(days=avg_gap * (i + 1))).strftime("%Y-%m-%d")
            for i in range(periods)
        ]

        # Historical stats
        hist_mean = round(float(np.mean(values)), 2)
        hist_std = round(float(np.std(values)), 2)
        hist_min = round(float(np.min(values)), 2)
        hist_max = round(float(np.max(values)), 2)

        return json.dumps({
            "status": "success",
            "dataset": dataset_name,
            "date_column": date_column,
            "value_column": value_column,
            "method": method_used,
            "historical_points": n,
            "historical_stats": {
                "mean": hist_mean, "std": hist_std, "min": hist_min, "max": hist_max,
            },
            "forecast_periods": periods,
            "forecast": [
                {"date": d, "value": v} for d, v in zip(forecast_dates, forecast_values)
            ],
            "trend_direction": "upward" if forecast_values[-1] > hist_mean else "downward",
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def trend_analysis(dataset_name: str, value_column: str, group_column: str = "") -> str:
    """Analyze trends: direction, rate of change, momentum, turning points."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        if value_column not in df.columns:
            return json.dumps({"error": f"Column '{value_column}' not found."})

        if group_column and group_column in df.columns:
            # Trend per group
            results = []
            for group, gdf in df.groupby(group_column):
                vals = pd.to_numeric(gdf[value_column], errors="coerce").dropna().values
                if len(vals) < 2:
                    continue
                x = np.arange(len(vals))
                slope, intercept = np.polyfit(x, vals, 1)
                pct_change = (vals[-1] - vals[0]) / abs(vals[0]) * 100 if vals[0] != 0 else 0

                results.append({
                    "group": str(group),
                    "data_points": len(vals),
                    "first_value": round(float(vals[0]), 2),
                    "last_value": round(float(vals[-1]), 2),
                    "slope": round(float(slope), 4),
                    "pct_change": round(float(pct_change), 2),
                    "direction": "upward" if slope > 0.01 else "downward" if slope < -0.01 else "flat",
                })
            results.sort(key=lambda x: abs(x["slope"]), reverse=True)
            return json.dumps({"status": "success", "grouped_trends": results}, default=str)
        else:
            vals = pd.to_numeric(df[value_column], errors="coerce").dropna().values
            if len(vals) < 2:
                return json.dumps({"error": "Need at least 2 data points."})

            x = np.arange(len(vals))
            slope, intercept = np.polyfit(x, vals, 1)

            # Moving average for smoothing
            window = min(5, len(vals) // 2) or 1
            ma = pd.Series(vals).rolling(window).mean().dropna().values

            # Detect turning points (local min/max)
            turning_points = []
            for i in range(1, len(vals) - 1):
                if vals[i] > vals[i-1] and vals[i] > vals[i+1]:
                    turning_points.append({"index": i, "value": round(float(vals[i]), 2), "type": "peak"})
                elif vals[i] < vals[i-1] and vals[i] < vals[i+1]:
                    turning_points.append({"index": i, "value": round(float(vals[i]), 2), "type": "trough"})

            pct_change = (vals[-1] - vals[0]) / abs(vals[0]) * 100 if vals[0] != 0 else 0

            return json.dumps({
                "status": "success",
                "dataset": dataset_name,
                "column": value_column,
                "data_points": len(vals),
                "slope": round(float(slope), 4),
                "intercept": round(float(intercept), 2),
                "direction": "upward" if slope > 0.01 else "downward" if slope < -0.01 else "flat",
                "pct_change_overall": round(float(pct_change), 2),
                "volatility_std": round(float(np.std(vals)), 2),
                "turning_points": turning_points[:10],
            }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def seasonal_decomposition(dataset_name: str, date_column: str,
                            value_column: str, period: int = 0) -> str:
    """Decompose time series into trend, seasonal, and residual components."""
    try:
        df = data_store.get_dataset(dataset_name)
        if df is None:
            return json.dumps({"error": f"Dataset '{dataset_name}' not found."})

        ts = df[[date_column, value_column]].copy()
        ts[date_column] = pd.to_datetime(ts[date_column], errors="coerce")
        ts = ts.dropna().sort_values(date_column)
        ts[value_column] = pd.to_numeric(ts[value_column], errors="coerce")
        ts = ts.dropna()

        values = ts[value_column].values
        n = len(values)

        if period <= 0:
            # Auto-detect period (try 7 for daily, 12 for monthly, 4 for quarterly)
            if n >= 28:
                period = 7
            elif n >= 12:
                period = min(4, n // 3)
            else:
                period = max(2, n // 3)

        if n < period * 2:
            return json.dumps({"error": f"Need at least {period * 2} data points for period={period}."})

        # Simple decomposition using moving average
        # Trend: moving average with window = period
        trend = pd.Series(values).rolling(window=period, center=True).mean().values

        # Seasonal: average of detrended values per position
        detrended = values - trend
        seasonal = np.zeros(n)
        for i in range(period):
            indices = list(range(i, n, period))
            valid = [detrended[j] for j in indices if not np.isnan(detrended[j])]
            avg = np.mean(valid) if valid else 0
            for j in indices:
                seasonal[j] = avg

        # Residual
        residual = values - trend - seasonal

        # Stats per component
        valid_trend = trend[~np.isnan(trend)]
        valid_residual = residual[~np.isnan(residual)]

        return json.dumps({
            "status": "success",
            "dataset": dataset_name,
            "period_used": period,
            "data_points": n,
            "trend_summary": {
                "start": round(float(valid_trend[0]), 2) if len(valid_trend) > 0 else None,
                "end": round(float(valid_trend[-1]), 2) if len(valid_trend) > 0 else None,
                "direction": "upward" if len(valid_trend) > 1 and valid_trend[-1] > valid_trend[0] else "downward",
            },
            "seasonal_pattern": [round(float(seasonal[i]), 2) for i in range(min(period, n))],
            "residual_stats": {
                "mean": round(float(np.nanmean(valid_residual)), 2) if len(valid_residual) > 0 else 0,
                "std": round(float(np.nanstd(valid_residual)), 2) if len(valid_residual) > 0 else 0,
            },
            "seasonality_strength": round(float(np.nanstd(seasonal) / max(np.nanstd(values), 0.001)), 3),
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


def forecast_comparison(dataset_name: str, date_column: str,
                         value_column: str, periods: int = 10) -> str:
    """Compare multiple forecasting methods side by side."""
    try:
        methods = ["linear", "moving_average", "exponential_smoothing"]
        results = {}

        for method in methods:
            raw = time_series_forecast(dataset_name, date_column, value_column, periods, method)
            parsed = json.loads(raw)
            if parsed.get("status") == "success":
                results[method] = {
                    "forecast": parsed["forecast"],
                    "trend_direction": parsed["trend_direction"],
                }
            else:
                results[method] = {"error": parsed.get("error", "Failed")}

        return json.dumps({
            "status": "success",
            "dataset": dataset_name,
            "periods": periods,
            "comparison": results,
        }, default=str)
    except Exception as e:
        return json.dumps({"error": str(e)})


# ----- OpenAI Tool Definitions -----

FORECASTING_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "time_series_forecast",
            "description": "Forecast future values for a time-series column using linear regression, moving average, or exponential smoothing.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset"},
                    "date_column": {"type": "string", "description": "Column containing dates/timestamps"},
                    "value_column": {"type": "string", "description": "Column containing values to forecast"},
                    "periods": {"type": "integer", "description": "Number of future periods to forecast (default 10)"},
                    "method": {"type": "string", "description": "Forecasting method: linear, moving_average, exponential_smoothing",
                               "enum": ["linear", "moving_average", "exponential_smoothing"]},
                },
                "required": ["dataset_name", "date_column", "value_column"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "trend_analysis",
            "description": "Analyze trends in a column: direction, slope, rate of change, turning points. Optionally group by another column.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset"},
                    "value_column": {"type": "string", "description": "Column to analyze trends for"},
                    "group_column": {"type": "string", "description": "Optional column to group trends by (e.g., product, region)"},
                },
                "required": ["dataset_name", "value_column"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "seasonal_decomposition",
            "description": "Decompose time series into trend, seasonal, and residual components.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset"},
                    "date_column": {"type": "string", "description": "Column containing dates"},
                    "value_column": {"type": "string", "description": "Column containing values"},
                    "period": {"type": "integer", "description": "Seasonal period (0 = auto-detect)"},
                },
                "required": ["dataset_name", "date_column", "value_column"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "forecast_comparison",
            "description": "Compare all forecasting methods (linear, moving average, exponential smoothing) side by side.",
            "parameters": {
                "type": "object",
                "properties": {
                    "dataset_name": {"type": "string", "description": "Name of the loaded dataset"},
                    "date_column": {"type": "string", "description": "Column containing dates"},
                    "value_column": {"type": "string", "description": "Column containing values to forecast"},
                    "periods": {"type": "integer", "description": "Number of future periods (default 10)"},
                },
                "required": ["dataset_name", "date_column", "value_column"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "time_series_forecast": time_series_forecast,
    "trend_analysis": trend_analysis,
    "seasonal_decomposition": seasonal_decomposition,
    "forecast_comparison": forecast_comparison,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
