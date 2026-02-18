"""
AI Fix Tools - Diagnoses and auto-fixes common agent configuration issues.
Runs diagnostics and generates fix recommendations.
"""

import os
import json
import subprocess
import sys
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

# Store fix history
_fix_history = []


def diagnose_issues() -> str:
    """Run full system diagnostics and identify fixable issues."""
    from tools.ai_test_tools import test_all_agents, AGENT_CONFIGS
    
    test_results = test_all_agents()
    issues = []
    fixes_available = []
    
    for name, result in test_results["agents"].items():
        if result["status"] == "missing_deps":
            for dep, installed in result["deps"].items():
                if not installed:
                    issues.append({
                        "agent": name,
                        "type": "missing_dependency",
                        "detail": f"Python package '{dep}' not installed",
                        "auto_fixable": True,
                        "fix_command": f"pip install {dep}",
                    })
                    fixes_available.append(f"pip install {dep}")
        
        if result["status"] == "not_configured":
            missing_vars = [v for v, ok in result["env_vars"].items() if not ok and v != "OPENAI_API_KEY"]
            if missing_vars:
                issues.append({
                    "agent": name,
                    "type": "missing_credentials",
                    "detail": f"Missing env vars: {', '.join(missing_vars)}",
                    "auto_fixable": False,
                    "suggestion": f"Configure {', '.join(missing_vars)} in .env file",
                })
        
        if result.get("module_import", "").startswith("error"):
            issues.append({
                "agent": name,
                "type": "import_error",
                "detail": result["module_import"],
                "auto_fixable": False,
                "suggestion": "Check module code for syntax or import errors",
            })
    
    return json.dumps({
        "total_issues": len(issues),
        "auto_fixable": len([i for i in issues if i.get("auto_fixable")]),
        "issues": issues,
        "unique_fix_commands": list(set(fixes_available)),
        "diagnosed_at": datetime.now().isoformat(),
    }, default=str)


def auto_fix_dependencies() -> str:
    """Automatically install missing Python dependencies."""
    from tools.ai_test_tools import test_all_agents
    
    test_results = test_all_agents()
    fixed = []
    failed = []
    
    for name, result in test_results["agents"].items():
        if result["status"] in ("missing_deps", "error"):
            for dep, installed in result.get("deps", {}).items():
                if not installed:
                    # Map module names to pip package names
                    pip_names = {
                        "slack_sdk": "slack_sdk",
                        "twilio": "twilio",
                        "boto3": "boto3",
                        "gspread": "gspread",
                        "dropbox": "dropbox",
                        "pymongo": "pymongo",
                        "stripe": "stripe",
                        "bs4": "beautifulsoup4",
                        "docx": "python-docx",
                        "mysql.connector": "mysql-connector-python",
                        "google.cloud.bigquery": "google-cloud-bigquery",
                        "googleapiclient": "google-api-python-client",
                        "snowflake.connector": "snowflake-connector-python",
                        "databricks.sql": "databricks-sql-connector",
                        "tableauserverclient": "tableauserverclient",
                        "msal": "msal",
                        "pinecone": "pinecone-client",
                    }
                    pip_name = pip_names.get(dep, dep)
                    try:
                        subprocess.check_call(
                            [sys.executable, "-m", "pip", "install", pip_name, "--quiet"],
                            timeout=120,
                        )
                        fixed.append({"package": pip_name, "agent": name, "status": "installed"})
                    except Exception as e:
                        failed.append({"package": pip_name, "agent": name, "error": str(e)[:100]})
    
    fix_record = {
        "action": "auto_fix_dependencies",
        "fixed": fixed,
        "failed": failed,
        "timestamp": datetime.now().isoformat(),
    }
    _fix_history.append(fix_record)
    return json.dumps(fix_record, default=str)


def get_fix_history() -> str:
    """Get the history of all fixes applied."""
    return json.dumps({"history": _fix_history, "total": len(_fix_history)}, default=str)


def generate_env_template() -> str:
    """Generate a .env template with all required variables."""
    from tools.ai_test_tools import AGENT_CONFIGS
    
    template_lines = ["# D4 Multi-Agent Platform - Environment Variables Template", ""]
    
    categories = {}
    for name, config in AGENT_CONFIGS.items():
        cat = config["category"]
        if cat not in categories:
            categories[cat] = []
        categories[cat].append((name, config))
    
    for cat, agents in categories.items():
        template_lines.append(f"# ─── {cat} ───")
        seen_vars = set()
        for name, config in agents:
            for var in config["env_vars"]:
                if var not in seen_vars:
                    val = os.getenv(var, "")
                    prefix = "" if val else "# "
                    display = val[:8] + "..." if val and len(val) > 8 else val
                    template_lines.append(f"{prefix}{var}={display if val else 'your_value_here'}")
                    seen_vars.add(var)
        template_lines.append("")
    
    return json.dumps({"template": "\n".join(template_lines)}, default=str)


AI_FIX_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "diagnose_issues",
            "description": "Run full system diagnostics and identify all fixable issues across agents",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "auto_fix_dependencies",
            "description": "Automatically install all missing Python dependencies for agents",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_fix_history",
            "description": "Get the history of all automated fixes applied",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "generate_env_template",
            "description": "Generate a .env template with all required environment variables",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
]

_DISPATCH = {
    "diagnose_issues": lambda a: diagnose_issues(),
    "auto_fix_dependencies": lambda a: auto_fix_dependencies(),
    "get_fix_history": lambda a: get_fix_history(),
    "generate_env_template": lambda a: generate_env_template(),
}


def handle_tool_call(tc):
    import json as _json
    name = tc.function.name
    args = _json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(name)
    if fn:
        try:
            return fn(args)
        except Exception as e:
            return _json.dumps({"error": str(e)})
    return _json.dumps({"error": f"Unknown tool: {name}"})


def create_tool_response(tc, result):
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
