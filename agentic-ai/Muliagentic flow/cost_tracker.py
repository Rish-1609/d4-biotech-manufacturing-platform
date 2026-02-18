"""
Cost Tracker — Real-time API / Tool / Workflow cost tracking for the D4 Agent platform.

Tracks every LLM call and agent invocation, estimates costs using model pricing,
and provides rich aggregation for the AI Tracker Cost tab.
"""

import threading
import uuid
from datetime import datetime, timedelta
from collections import defaultdict

# ═══════════════════════════════════════════════════════════════════
# OpenAI Model Pricing (USD per 1 million tokens) — Feb 2025
# ═══════════════════════════════════════════════════════════════════
MODEL_PRICING = {
    # GPT-4.1 family
    "gpt-4.1":       {"input": 2.00,  "output": 8.00},
    "gpt-4.1-mini":  {"input": 0.40,  "output": 1.60},
    "gpt-4.1-nano":  {"input": 0.10,  "output": 0.40},
    # GPT-4o family
    "gpt-4o":        {"input": 2.50,  "output": 10.00},
    "gpt-4o-mini":   {"input": 0.15,  "output": 0.60},
    # GPT-4 Turbo
    "gpt-4-turbo":   {"input": 10.00, "output": 30.00},
    "gpt-4":         {"input": 30.00, "output": 60.00},
    # GPT-3.5
    "gpt-3.5-turbo": {"input": 0.50,  "output": 1.50},
    # o-series reasoning
    "o4-mini":       {"input": 1.10,  "output": 4.40},
    "o3-mini":       {"input": 1.10,  "output": 4.40},
}

# Average tokens per LLM roundtrip (conservative estimates based on agent patterns)
# Planning agent: ~600 in, ~400 out
# Tool-calling agents: ~1200 in (system prompt + history), ~500 out per turn, ~2 turns avg
DEFAULT_TOKENS_PER_CALL = {"input": 1200, "output": 600}

# Estimated LLM roundtrips per agent type (some agents do multi-turn tool calling)
AGENT_LLM_CALLS = {
    "planning": 1,
    "direct_response": 0,
    "reflection": 2,
    "reporting": 2,
    "analysis": 3,
    "profiling": 2,
    "forecasting": 2,
    "visualization": 2,
    "ingestion": 1,
    "document": 2,
    "transform": 2,
    # Default for most agents is 2 (one planning call + one tool call)
}

# External tool costs per invocation (optional — for third-party API costs)
TOOL_COSTS = {
    "stripe": 0.0,       # Stripe doesn't charge per API call
    "razorpay": 0.0,
    "quickbooks": 0.0,
    "plaid": 0.001,      # Plaid charges per API call in production
    "xero": 0.0,
    "azure_iot": 0.0004, # Azure IoT Hub message cost ~$0.0004/msg
    "opcua": 0.0,
    "tavily_search": 0.001,  # Tavily charges per search
    "mcp": 0.0,
}


class CostTracker:
    """Singleton cost event tracker with rich aggregation."""

    _instance = None
    _lock_cls = threading.Lock()

    def __init__(self):
        self._events: list[dict] = []
        self._lock = threading.Lock()

    @classmethod
    def instance(cls) -> "CostTracker":
        if cls._instance is None:
            with cls._lock_cls:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    # ───────────────────────────────────────────────────────
    # Recording
    # ───────────────────────────────────────────────────────

    def record_agent_cost(
        self,
        agent: str,
        model: str = "gpt-4.1-mini",
        time_ms: float = 0.0,
        workflow_id: str | None = None,
        category: str = "Unknown",
        tokens_in: int | None = None,
        tokens_out: int | None = None,
        llm_calls: int | None = None,
        tool_calls: int = 0,
        success: bool = True,
    ) -> dict:
        """Record a single agent invocation cost event."""

        # Skip non-LLM agents
        if agent in ("direct_response",):
            return {}

        # Determine LLM call count
        if llm_calls is None:
            llm_calls = AGENT_LLM_CALLS.get(agent, 2)

        # Estimate tokens if not provided
        est_in = tokens_in if tokens_in is not None else (DEFAULT_TOKENS_PER_CALL["input"] * llm_calls)
        est_out = tokens_out if tokens_out is not None else (DEFAULT_TOKENS_PER_CALL["output"] * llm_calls)

        # Calculate LLM cost
        pricing = MODEL_PRICING.get(model, MODEL_PRICING.get("gpt-4.1-mini", {"input": 0.40, "output": 1.60}))
        llm_cost = (est_in * pricing["input"] + est_out * pricing["output"]) / 1_000_000

        # Calculate tool/external API cost
        tool_cost = TOOL_COSTS.get(agent, 0.0) * max(tool_calls, 1) if agent in TOOL_COSTS else 0.0

        total_cost = llm_cost + tool_cost

        event = {
            "id": uuid.uuid4().hex[:8],
            "agent": agent,
            "model": model,
            "time_ms": round(time_ms, 1),
            "tokens_in": est_in,
            "tokens_out": est_out,
            "llm_calls": llm_calls,
            "tool_calls": tool_calls,
            "llm_cost_usd": round(llm_cost, 6),
            "tool_cost_usd": round(tool_cost, 6),
            "total_cost_usd": round(total_cost, 6),
            "workflow_id": workflow_id,
            "category": category,
            "success": success,
            "timestamp": datetime.now().isoformat(),
        }

        with self._lock:
            self._events.append(event)

        return event

    def record_planning_cost(self, model: str = "gpt-4.1-mini", workflow_id: str | None = None) -> dict:
        """Record cost for the planning agent's LLM call."""
        return self.record_agent_cost(
            agent="planning",
            model=model,
            llm_calls=1,
            tokens_in=800,
            tokens_out=400,
            category="Core",
            workflow_id=workflow_id,
        )

    # ───────────────────────────────────────────────────────
    # Aggregation
    # ───────────────────────────────────────────────────────

    def _events_in_range(self, start: datetime | None = None, end: datetime | None = None) -> list[dict]:
        """Filter events by time range."""
        result = []
        for e in self._events:
            ts = datetime.fromisoformat(e["timestamp"])
            if start and ts < start:
                continue
            if end and ts > end:
                continue
            result.append(e)
        return result

    def get_full_summary(self, agent_configs: dict | None = None) -> dict:
        """Return comprehensive cost data for the Cost tab."""
        now = datetime.now()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        week_start = today_start - timedelta(days=7)
        month_start = today_start - timedelta(days=30)

        all_events = list(self._events)
        today_events = self._events_in_range(start=today_start)
        week_events = self._events_in_range(start=week_start)
        month_events = self._events_in_range(start=month_start)

        # ── KPIs ──
        kpis = {
            "total_cost": round(sum(e["total_cost_usd"] for e in all_events), 4),
            "today_cost": round(sum(e["total_cost_usd"] for e in today_events), 4),
            "week_cost": round(sum(e["total_cost_usd"] for e in week_events), 4),
            "month_cost": round(sum(e["total_cost_usd"] for e in month_events), 4),
            "total_api_calls": sum(e["llm_calls"] for e in all_events),
            "total_tokens_in": sum(e["tokens_in"] for e in all_events),
            "total_tokens_out": sum(e["tokens_out"] for e in all_events),
            "total_llm_cost": round(sum(e["llm_cost_usd"] for e in all_events), 4),
            "total_tool_cost": round(sum(e["tool_cost_usd"] for e in all_events), 4),
            "total_events": len(all_events),
            "avg_cost_per_workflow": 0.0,
        }

        # Average cost per workflow
        workflow_costs = defaultdict(float)
        for e in all_events:
            if e.get("workflow_id"):
                workflow_costs[e["workflow_id"]] += e["total_cost_usd"]
        if workflow_costs:
            kpis["avg_cost_per_workflow"] = round(
                sum(workflow_costs.values()) / len(workflow_costs), 4
            )

        # ── Cost by Agent ──
        by_agent: dict[str, dict] = defaultdict(lambda: {
            "calls": 0, "llm_cost": 0.0, "tool_cost": 0.0, "total_cost": 0.0,
            "tokens_in": 0, "tokens_out": 0, "avg_time_ms": 0.0, "total_time_ms": 0.0,
        })
        for e in all_events:
            a = by_agent[e["agent"]]
            a["calls"] += 1
            a["llm_cost"] += e["llm_cost_usd"]
            a["tool_cost"] += e["tool_cost_usd"]
            a["total_cost"] += e["total_cost_usd"]
            a["tokens_in"] += e["tokens_in"]
            a["tokens_out"] += e["tokens_out"]
            a["total_time_ms"] += e["time_ms"]

        agent_breakdown = []
        for name, data in sorted(by_agent.items(), key=lambda x: x[1]["total_cost"], reverse=True):
            agent_breakdown.append({
                "agent": name,
                "calls": data["calls"],
                "llm_cost": round(data["llm_cost"], 6),
                "tool_cost": round(data["tool_cost"], 6),
                "total_cost": round(data["total_cost"], 6),
                "tokens_in": data["tokens_in"],
                "tokens_out": data["tokens_out"],
                "avg_time_ms": round(data["total_time_ms"] / data["calls"], 1) if data["calls"] else 0,
                "avg_cost": round(data["total_cost"] / data["calls"], 6) if data["calls"] else 0,
            })

        # ── Cost by Model ──
        by_model: dict[str, dict] = defaultdict(lambda: {
            "calls": 0, "cost": 0.0, "tokens_in": 0, "tokens_out": 0,
        })
        for e in all_events:
            m = by_model[e["model"]]
            m["calls"] += e["llm_calls"]
            m["cost"] += e["llm_cost_usd"]
            m["tokens_in"] += e["tokens_in"]
            m["tokens_out"] += e["tokens_out"]

        model_breakdown = []
        for name, data in sorted(by_model.items(), key=lambda x: x[1]["cost"], reverse=True):
            model_breakdown.append({
                "model": name,
                "calls": data["calls"],
                "cost": round(data["cost"], 6),
                "tokens_in": data["tokens_in"],
                "tokens_out": data["tokens_out"],
            })

        # ── Cost by Category ──
        by_category: dict[str, dict] = defaultdict(lambda: {
            "calls": 0, "cost": 0.0, "agents": set(),
        })
        for e in all_events:
            cat = e.get("category", "Unknown")
            c = by_category[cat]
            c["calls"] += 1
            c["cost"] += e["total_cost_usd"]
            c["agents"].add(e["agent"])

        category_breakdown = []
        for name, data in sorted(by_category.items(), key=lambda x: x[1]["cost"], reverse=True):
            category_breakdown.append({
                "category": name,
                "calls": data["calls"],
                "cost": round(data["cost"], 6),
                "agent_count": len(data["agents"]),
            })

        # ── Cost by Workflow ──
        workflows: dict[str, dict] = defaultdict(lambda: {
            "agents": [], "cost": 0.0, "llm_cost": 0.0, "tool_cost": 0.0,
            "tokens_in": 0, "tokens_out": 0, "started_at": None,
        })
        for e in all_events:
            wf_id = e.get("workflow_id")
            if not wf_id:
                continue
            w = workflows[wf_id]
            w["agents"].append(e["agent"])
            w["cost"] += e["total_cost_usd"]
            w["llm_cost"] += e["llm_cost_usd"]
            w["tool_cost"] += e["tool_cost_usd"]
            w["tokens_in"] += e["tokens_in"]
            w["tokens_out"] += e["tokens_out"]
            if w["started_at"] is None or e["timestamp"] < w["started_at"]:
                w["started_at"] = e["timestamp"]

        workflow_breakdown = []
        for wf_id, data in sorted(workflows.items(), key=lambda x: x[1].get("started_at", ""), reverse=True):
            workflow_breakdown.append({
                "workflow_id": wf_id,
                "agents": data["agents"],
                "agent_count": len(set(data["agents"])),
                "total_cost": round(data["cost"], 6),
                "llm_cost": round(data["llm_cost"], 6),
                "tool_cost": round(data["tool_cost"], 6),
                "tokens_in": data["tokens_in"],
                "tokens_out": data["tokens_out"],
                "started_at": data["started_at"],
            })

        # ── Daily Cost Trend (last 30 days) ──
        daily_trend = []
        for i in range(30):
            day = today_start - timedelta(days=29 - i)
            next_day = day + timedelta(days=1)
            day_events = self._events_in_range(start=day, end=next_day)
            daily_trend.append({
                "date": day.strftime("%Y-%m-%d"),
                "cost": round(sum(e["total_cost_usd"] for e in day_events), 6),
                "llm_cost": round(sum(e["llm_cost_usd"] for e in day_events), 6),
                "tool_cost": round(sum(e["tool_cost_usd"] for e in day_events), 6),
                "calls": len(day_events),
                "tokens": sum(e["tokens_in"] + e["tokens_out"] for e in day_events),
            })

        # ── Hourly Trend (today) ──
        hourly_trend = []
        for h in range(24):
            hour_start = today_start.replace(hour=h)
            hour_end = hour_start + timedelta(hours=1)
            hour_events = self._events_in_range(start=hour_start, end=hour_end)
            hourly_trend.append({
                "hour": f"{h:02d}:00",
                "cost": round(sum(e["total_cost_usd"] for e in hour_events), 6),
                "calls": len(hour_events),
            })

        # ── Recent Events ──
        recent_events = list(reversed(all_events[-50:]))

        # ── Model Pricing Reference ──
        pricing_ref = []
        for model, prices in MODEL_PRICING.items():
            pricing_ref.append({
                "model": model,
                "input_per_1m": prices["input"],
                "output_per_1m": prices["output"],
                "est_per_call": round(
                    (DEFAULT_TOKENS_PER_CALL["input"] * prices["input"] +
                     DEFAULT_TOKENS_PER_CALL["output"] * prices["output"]) / 1_000_000, 6
                ),
            })

        return {
            "kpis": kpis,
            "by_agent": agent_breakdown,
            "by_model": model_breakdown,
            "by_category": category_breakdown,
            "by_workflow": workflow_breakdown[:20],  # Last 20 workflows
            "daily_trend": daily_trend,
            "hourly_trend": hourly_trend,
            "recent_events": recent_events,
            "pricing_reference": pricing_ref,
        }

    def reset(self):
        """Clear all events (for testing)."""
        with self._lock:
            self._events.clear()


# Module-level convenience functions
def get_tracker() -> CostTracker:
    return CostTracker.instance()
