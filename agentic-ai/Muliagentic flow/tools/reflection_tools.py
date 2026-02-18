"""
Tool definitions for the Reflection Agent.
LLM-based output validation – checks completeness, accuracy, and format.
No external dependencies beyond OpenAI.
"""

import json
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()
_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def _llm_evaluate(system: str, user: str, model: str = "gpt-4.1-mini") -> str:
    """Call LLM for structured evaluation."""
    try:
        resp = _client.chat.completions.create(
            model=model,
            messages=[{"role": "system", "content": system},
                      {"role": "user", "content": user}],
            temperature=0.1,
            max_tokens=2000,
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        return json.dumps({"error": str(e)})


# ─── Tool functions ──────────────────────────────────────────────────

def validate_output_completeness(original_request: str, agent_output: str) -> str:
    """Check if the output addresses every part of the original request."""
    sys_prompt = (
        "You are an output-validation specialist. Given an original user request "
        "and an agent's output, determine whether the output fully addresses every "
        "part of the request. Respond ONLY with valid JSON:\n"
        '{"complete": true/false, "score": 0-100, "missing_parts": ["..."], "suggestions": ["..."]}'
    )
    user_msg = (
        f"### Original Request\n{original_request}\n\n"
        f"### Agent Output\n{agent_output}"
    )
    raw = _llm_evaluate(sys_prompt, user_msg)
    try:
        parsed = json.loads(raw)
        parsed["status"] = "success"
        return json.dumps(parsed)
    except json.JSONDecodeError:
        return json.dumps({"status": "success", "raw_evaluation": raw})


def validate_data_accuracy(claimed_facts: str, source_data: str) -> str:
    """Cross-check numbers and facts in the output against source data."""
    sys_prompt = (
        "You are a data-accuracy auditor. Compare the claimed facts/numbers against "
        "the source data. Respond ONLY with valid JSON:\n"
        '{"accurate": true/false, "score": 0-100, '
        '"discrepancies": [{"claim": "...", "actual": "...", "severity": "low|medium|high"}], '
        '"verified_facts": ["..."]}'
    )
    user_msg = (
        f"### Claimed Facts / Output\n{claimed_facts}\n\n"
        f"### Source Data\n{source_data}"
    )
    raw = _llm_evaluate(sys_prompt, user_msg)
    try:
        parsed = json.loads(raw)
        parsed["status"] = "success"
        return json.dumps(parsed)
    except json.JSONDecodeError:
        return json.dumps({"status": "success", "raw_evaluation": raw})


def check_format_compliance(output_text: str, expected_format: str) -> str:
    """Verify the output meets specific format requirements."""
    sys_prompt = (
        "You are a format-compliance checker. Given the output and the expected "
        "format specification, determine if the output matches. Respond ONLY with valid JSON:\n"
        '{"compliant": true/false, "score": 0-100, '
        '"violations": [{"rule": "...", "detail": "..."}], '
        '"fixes": ["..."]}'
    )
    user_msg = (
        f"### Output Text\n{output_text}\n\n"
        f"### Expected Format\n{expected_format}"
    )
    raw = _llm_evaluate(sys_prompt, user_msg)
    try:
        parsed = json.loads(raw)
        parsed["status"] = "success"
        return json.dumps(parsed)
    except json.JSONDecodeError:
        return json.dumps({"status": "success", "raw_evaluation": raw})


def generate_quality_score(original_request: str, agent_output: str,
                           criteria: str = "") -> str:
    """Generate an overall quality score with breakdown by criteria."""
    default_criteria = (
        "relevance, completeness, accuracy, clarity, actionability"
    )
    crit = criteria or default_criteria
    sys_prompt = (
        "You are a quality-assessment expert. Rate the agent output on these criteria: "
        f"{crit}. Respond ONLY with valid JSON:\n"
        '{"overall_score": 0-100, "grade": "A/B/C/D/F", '
        '"criteria_scores": {"criterion": score, ...}, '
        '"strengths": ["..."], "weaknesses": ["..."], "recommendations": ["..."]}'
    )
    user_msg = (
        f"### Original Request\n{original_request}\n\n"
        f"### Agent Output\n{agent_output}"
    )
    raw = _llm_evaluate(sys_prompt, user_msg)
    try:
        parsed = json.loads(raw)
        parsed["status"] = "success"
        return json.dumps(parsed)
    except json.JSONDecodeError:
        return json.dumps({"status": "success", "raw_evaluation": raw})


def reflect_and_improve(original_request: str, agent_output: str) -> str:
    """Deep reflection: identify issues and produce an improved version."""
    sys_prompt = (
        "You are a reflective-improvement agent. Analyse the original request and "
        "the agent output. Identify weaknesses, then produce an IMPROVED version of "
        "the output. Respond ONLY with valid JSON:\n"
        '{"issues_found": ["..."], "severity": "low|medium|high", '
        '"improved_output": "...", "changes_made": ["..."], "confidence": 0-100}'
    )
    user_msg = (
        f"### Original Request\n{original_request}\n\n"
        f"### Agent Output\n{agent_output}"
    )
    raw = _llm_evaluate(sys_prompt, user_msg)
    try:
        parsed = json.loads(raw)
        parsed["status"] = "success"
        return json.dumps(parsed)
    except json.JSONDecodeError:
        return json.dumps({"status": "success", "raw_evaluation": raw})


# ─── OpenAI function definitions ────────────────────────────────────

REFLECTION_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "validate_output_completeness",
        "description": "Check if agent output fully addresses the original request.",
        "parameters": {"type": "object", "properties": {
            "original_request": {"type": "string", "description": "The original user request"},
            "agent_output": {"type": "string", "description": "The agent's full output to validate"}
        }, "required": ["original_request", "agent_output"]}}},
    {"type": "function", "function": {
        "name": "validate_data_accuracy",
        "description": "Cross-check facts/numbers in output against source data.",
        "parameters": {"type": "object", "properties": {
            "claimed_facts": {"type": "string", "description": "The output containing facts to verify"},
            "source_data": {"type": "string", "description": "Source data to verify against"}
        }, "required": ["claimed_facts", "source_data"]}}},
    {"type": "function", "function": {
        "name": "check_format_compliance",
        "description": "Verify output meets specific format requirements.",
        "parameters": {"type": "object", "properties": {
            "output_text": {"type": "string"},
            "expected_format": {"type": "string", "description": "Description of expected format"}
        }, "required": ["output_text", "expected_format"]}}},
    {"type": "function", "function": {
        "name": "generate_quality_score",
        "description": "Rate output quality on multiple criteria (0-100 score).",
        "parameters": {"type": "object", "properties": {
            "original_request": {"type": "string"},
            "agent_output": {"type": "string"},
            "criteria": {"type": "string", "description": "Comma-separated criteria (optional)"}
        }, "required": ["original_request", "agent_output"]}}},
    {"type": "function", "function": {
        "name": "reflect_and_improve",
        "description": "Deep reflection: analyse output, find issues, and produce improved version.",
        "parameters": {"type": "object", "properties": {
            "original_request": {"type": "string"},
            "agent_output": {"type": "string"}
        }, "required": ["original_request", "agent_output"]}}},
]

_DISPATCH = {
    "validate_output_completeness": lambda a: validate_output_completeness(a["original_request"], a["agent_output"]),
    "validate_data_accuracy": lambda a: validate_data_accuracy(a["claimed_facts"], a["source_data"]),
    "check_format_compliance": lambda a: check_format_compliance(a["output_text"], a["expected_format"]),
    "generate_quality_score": lambda a: generate_quality_score(a["original_request"], a["agent_output"], a.get("criteria", "")),
    "reflect_and_improve": lambda a: reflect_and_improve(a["original_request"], a["agent_output"]),
}


def handle_tool_call(tc) -> str:
    name = tc.function.name
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(name)
    if fn:
        return fn(args)
    return json.dumps({"status": "error", "error": f"Unknown tool: {name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
