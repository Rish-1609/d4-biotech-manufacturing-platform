"""
AI Test Tools - Tests the configuration and health of all agent integrations.
"""

import os
import json
import importlib
from dotenv import load_dotenv

load_dotenv()

# Define all agent configurations
AGENT_CONFIGS = {
    # Core agents (no external credentials needed)
    "planning": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "agents.planning_agent", "deps": ["openai"]},
    "ingestion": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.ingestion_tools", "deps": ["pandas"]},
    "analysis": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.analysis_tools", "deps": ["pandas"]},
    "profiling": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.profiling_tools", "deps": ["pandas"]},
    "visualization": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.visualization_tools", "deps": ["matplotlib", "pandas"]},
    "mapping": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.mapping_tools", "deps": ["pandas"]},
    "reconciliation": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.reconciliation_tools", "deps": ["pandas"]},
    "document": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.document_tools", "deps": []},
    "forecasting": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.forecasting_tools", "deps": ["pandas", "numpy"]},
    "web": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.web_tools", "deps": ["requests", "bs4"], "optional_env": ["TAVILY_API_KEY"]},
    "reporting": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.reporting_tools", "deps": ["docx"]},
    "screen": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.screen_tools", "deps": []},
    "data_loader": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.data_loader_tools", "deps": ["requests", "pandas"]},
    "reinforcement": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.reinforcement_tools", "deps": []},
    "transform": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.transform_tools", "deps": ["pandas"]},
    "reflection": {"category": "Core", "env_vars": ["OPENAI_API_KEY"], "module": "tools.reflection_tools", "deps": []},
    # Email/Calendar
    "email": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "GMAIL_ADDRESS", "GMAIL_APP_PASSWORD"], "module": "tools.email_tools", "deps": []},
    "calendar": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "GMAIL_ADDRESS", "GMAIL_APP_PASSWORD"], "module": "tools.calendar_tools", "deps": []},
    # Communication
    "slack": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "SLACK_BOT_TOKEN"], "module": "tools.slack_tools", "deps": ["slack_sdk"]},
    "teams": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "MS_TEAMS_WEBHOOK_URL"], "module": "tools.teams_tools", "deps": ["requests"]},
    "whatsapp": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"], "module": "tools.whatsapp_tools", "deps": ["twilio"]},
    "discord": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "DISCORD_WEBHOOK_URL"], "module": "tools.discord_tools", "deps": ["requests"]},
    "twilio_sms": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_SMS_FROM"], "module": "tools.twilio_sms_tools", "deps": ["twilio"]},
    "telegram": {"category": "Communication", "env_vars": ["OPENAI_API_KEY", "TELEGRAM_BOT_TOKEN"], "module": "tools.telegram_tools", "deps": ["requests"]},
    # CRM
    "hubspot": {"category": "CRM", "env_vars": ["OPENAI_API_KEY", "HUBSPOT_API_KEY"], "module": "tools.hubspot_tools", "deps": ["requests"]},
    "salesforce": {"category": "CRM", "env_vars": ["OPENAI_API_KEY", "SALESFORCE_INSTANCE_URL", "SALESFORCE_ACCESS_TOKEN"], "module": "tools.salesforce_tools", "deps": ["requests"]},
    "pipedrive": {"category": "CRM", "env_vars": ["OPENAI_API_KEY", "PIPEDRIVE_API_TOKEN", "PIPEDRIVE_DOMAIN"], "module": "tools.pipedrive_tools", "deps": ["requests"]},
    # Cloud Storage
    "aws_s3": {"category": "Cloud Storage", "env_vars": ["OPENAI_API_KEY", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_S3_BUCKET"], "module": "tools.aws_s3_tools", "deps": ["boto3"]},
    "google_drive": {"category": "Cloud Storage", "env_vars": ["OPENAI_API_KEY", "GOOGLE_SERVICE_ACCOUNT_JSON"], "module": "tools.google_drive_tools", "deps": ["googleapiclient"]},
    "google_sheets": {"category": "Productivity", "env_vars": ["OPENAI_API_KEY", "GOOGLE_SERVICE_ACCOUNT_JSON"], "module": "tools.google_sheets_tools", "deps": ["gspread"]},
    "dropbox": {"category": "Cloud Storage", "env_vars": ["OPENAI_API_KEY", "DROPBOX_ACCESS_TOKEN"], "module": "tools.dropbox_tools", "deps": ["dropbox"]},
    # Productivity
    "notion": {"category": "Productivity", "env_vars": ["OPENAI_API_KEY", "NOTION_API_KEY"], "module": "tools.notion_tools", "deps": ["requests"]},
    "confluence": {"category": "Productivity", "env_vars": ["OPENAI_API_KEY", "CONFLUENCE_URL", "CONFLUENCE_EMAIL", "CONFLUENCE_API_TOKEN"], "module": "tools.confluence_tools", "deps": ["requests"]},
    # Databases
    "mongodb": {"category": "Database", "env_vars": ["OPENAI_API_KEY", "MONGODB_URI", "MONGODB_DATABASE"], "module": "tools.mongodb_tools", "deps": ["pymongo"]},
    "bigquery": {"category": "Database", "env_vars": ["OPENAI_API_KEY", "GOOGLE_SERVICE_ACCOUNT_JSON", "BIGQUERY_PROJECT"], "module": "tools.bigquery_tools", "deps": ["google.cloud.bigquery"]},
    "mysql_db": {"category": "Database", "env_vars": ["OPENAI_API_KEY", "MYSQL_HOST", "MYSQL_USER", "MYSQL_PASSWORD", "MYSQL_DATABASE"], "module": "tools.mysql_db_tools", "deps": ["mysql.connector"]},
    "pinecone": {"category": "Database", "env_vars": ["OPENAI_API_KEY", "PINECONE_API_KEY"], "module": "tools.pinecone_tools", "deps": ["pinecone"]},
    # BI Platforms
    "snowflake": {"category": "BI Platform", "env_vars": ["OPENAI_API_KEY", "SNOWFLAKE_ACCOUNT", "SNOWFLAKE_USER", "SNOWFLAKE_PASSWORD"], "module": "tools.snowflake_tools", "deps": ["snowflake.connector"]},
    "databricks": {"category": "BI Platform", "env_vars": ["OPENAI_API_KEY", "DATABRICKS_HOST", "DATABRICKS_TOKEN"], "module": "tools.databricks_tools", "deps": ["databricks.sql"]},
    "tableau": {"category": "BI Platform", "env_vars": ["OPENAI_API_KEY", "TABLEAU_SERVER", "TABLEAU_TOKEN_NAME", "TABLEAU_TOKEN_VALUE"], "module": "tools.tableau_tools", "deps": ["tableauserverclient"]},
    "powerbi": {"category": "BI Platform", "env_vars": ["OPENAI_API_KEY", "POWERBI_CLIENT_ID", "POWERBI_CLIENT_SECRET", "POWERBI_TENANT_ID"], "module": "tools.powerbi_tools", "deps": ["requests", "msal"]},
    # Project Management / Finance
    "jira": {"category": "Project Management", "env_vars": ["OPENAI_API_KEY", "JIRA_URL", "JIRA_EMAIL", "JIRA_API_TOKEN"], "module": "tools.jira_tools", "deps": ["requests"]},
    "stripe": {"category": "Finance", "env_vars": ["OPENAI_API_KEY", "STRIPE_SECRET_KEY"], "module": "tools.stripe_tools", "deps": ["stripe"]},
    # Payment / Accounting
    "razorpay": {"category": "Finance", "env_vars": ["OPENAI_API_KEY", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"], "module": "tools.razorpay_tools", "deps": ["razorpay"]},
    "quickbooks": {"category": "Finance", "env_vars": ["OPENAI_API_KEY", "QUICKBOOKS_CLIENT_ID", "QUICKBOOKS_CLIENT_SECRET", "QUICKBOOKS_REFRESH_TOKEN", "QUICKBOOKS_REALM_ID"], "module": "tools.quickbooks_tools", "deps": ["requests"]},
    "plaid": {"category": "Finance", "env_vars": ["OPENAI_API_KEY", "PLAID_CLIENT_ID", "PLAID_SECRET"], "module": "tools.plaid_tools", "deps": ["plaid-python"]},
    "xero": {"category": "Finance", "env_vars": ["OPENAI_API_KEY", "XERO_CLIENT_ID", "XERO_CLIENT_SECRET", "XERO_REFRESH_TOKEN", "XERO_TENANT_ID"], "module": "tools.xero_tools", "deps": ["requests"]},
    # IoT / Industrial
    "azure_iot": {"category": "IoT", "env_vars": ["OPENAI_API_KEY", "AZURE_IOT_HUB_CONNECTION_STRING"], "module": "tools.azure_iot_tools", "deps": ["azure-iot-hub"]},
    "opcua": {"category": "IoT", "env_vars": ["OPENAI_API_KEY", "OPCUA_SERVER_URL"], "module": "tools.opcua_tools", "deps": ["opcua"]},
    # MCP
    "mcp": {"category": "Infrastructure", "env_vars": ["OPENAI_API_KEY"], "optional_env": ["GITHUB_TOKEN", "GOOGLE_MAPS_API_KEY", "BRAVE_API_KEY", "SLACK_BOT_TOKEN", "SLACK_TEAM_ID"], "module": "tools.mcp_tools", "deps": []},
}


def test_agent(agent_name: str) -> dict:
    """Test a single agent's configuration and health."""
    config = AGENT_CONFIGS.get(agent_name)
    if not config:
        return {"agent": agent_name, "status": "unknown", "error": "Agent not in config registry"}
    
    result = {
        "agent": agent_name,
        "category": config["category"],
        "env_vars": {},
        "deps": {},
        "module_import": "untested",
        "status": "unknown",
        "issues": [],
    }
    
    # Check env vars
    all_env_ok = True
    for var in config["env_vars"]:
        val = os.getenv(var, "")
        is_set = bool(val)
        result["env_vars"][var] = is_set
        if not is_set and var != "OPENAI_API_KEY":  # OPENAI is always needed
            all_env_ok = False
            result["issues"].append(f"Missing env var: {var}")
    
    # Check OPENAI_API_KEY specifically
    if not os.getenv("OPENAI_API_KEY", ""):
        result["env_vars"]["OPENAI_API_KEY"] = False
        result["issues"].append("Missing OPENAI_API_KEY (required for all agents)")
        all_env_ok = False
    
    # Check Python dependencies
    all_deps_ok = True
    for dep in config["deps"]:
        try:
            importlib.import_module(dep)
            result["deps"][dep] = True
        except ImportError:
            result["deps"][dep] = False
            all_deps_ok = False
            result["issues"].append(f"Missing Python package: {dep}")
    
    # Try importing the module
    try:
        importlib.import_module(config["module"])
        result["module_import"] = "ok"
    except Exception as e:
        result["module_import"] = f"error: {str(e)[:100]}"
        result["issues"].append(f"Module import error: {str(e)[:100]}")
    
    # Determine overall status
    if result["module_import"] == "ok" and all_env_ok and all_deps_ok:
        result["status"] = "ready"
    elif result["module_import"] == "ok" and all_deps_ok and not all_env_ok:
        # Core agents that only need OPENAI_API_KEY
        if config["category"] == "Core" and os.getenv("OPENAI_API_KEY", ""):
            result["status"] = "ready"
        else:
            result["status"] = "not_configured"
    elif not all_deps_ok:
        result["status"] = "missing_deps"
    else:
        result["status"] = "error"
    
    return result


def test_all_agents() -> dict:
    """Test all agents and return comprehensive status."""
    results = {}
    summary = {"ready": 0, "not_configured": 0, "missing_deps": 0, "error": 0, "unknown": 0}
    
    for name in AGENT_CONFIGS:
        r = test_agent(name)
        results[name] = r
        summary[r["status"]] = summary.get(r["status"], 0) + 1
    
    return {"agents": results, "summary": summary, "total": len(AGENT_CONFIGS)}


# Tool defs for the AI Test agent
AI_TEST_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "test_all_agents",
            "description": "Test the configuration, dependencies, and health of all agents in the system",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "test_single_agent",
            "description": "Test a specific agent's configuration and health",
            "parameters": {
                "type": "object",
                "properties": {
                    "agent_name": {"type": "string", "description": "Name of the agent to test"},
                },
                "required": ["agent_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_agent_config",
            "description": "Get the configuration requirements for a specific agent (env vars, deps)",
            "parameters": {
                "type": "object",
                "properties": {
                    "agent_name": {"type": "string", "description": "Name of the agent"},
                },
                "required": ["agent_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_system_health",
            "description": "Get overall system health: Python version, key packages, disk space, memory",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    },
]

_DISPATCH = {
    "test_all_agents": lambda a: test_all_agents_json(),
    "test_single_agent": lambda a: test_single_agent_json(a.get("agent_name", "")),
    "get_agent_config": lambda a: get_agent_config_json(a.get("agent_name", "")),
    "get_system_health": lambda a: get_system_health_json(),
}


def test_all_agents_json():
    return json.dumps(test_all_agents(), default=str)

def test_single_agent_json(agent_name):
    return json.dumps(test_agent(agent_name), default=str)

def get_agent_config_json(agent_name):
    config = AGENT_CONFIGS.get(agent_name, {})
    return json.dumps({"agent": agent_name, "config": config}, default=str)

def get_system_health_json():
    import sys, platform, shutil
    health = {
        "python_version": sys.version,
        "platform": platform.platform(),
        "openai_key_set": bool(os.getenv("OPENAI_API_KEY", "")),
    }
    try:
        usage = shutil.disk_usage(".")
        health["disk_free_gb"] = round(usage.free / (1024**3), 1)
    except:
        pass
    try:
        import psutil
        health["memory_percent"] = psutil.virtual_memory().percent
        health["cpu_percent"] = psutil.cpu_percent(interval=0.5)
    except ImportError:
        health["memory_percent"] = "N/A (psutil not installed)"
    return json.dumps(health, default=str)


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
