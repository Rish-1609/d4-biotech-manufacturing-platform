"""
Salesforce REST API integration tools - Query, create, update records.
Requires SALESFORCE_INSTANCE_URL, SALESFORCE_ACCESS_TOKEN in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

SALESFORCE_INSTANCE_URL = os.getenv("SALESFORCE_INSTANCE_URL", "").rstrip("/")
SALESFORCE_ACCESS_TOKEN = os.getenv("SALESFORCE_ACCESS_TOKEN", "")


def _headers():
    return {"Authorization": f"Bearer {SALESFORCE_ACCESS_TOKEN}", "Content-Type": "application/json"}


def _base_url():
    return f"{SALESFORCE_INSTANCE_URL}/services/data/v59.0"


def query_salesforce(soql_query: str) -> str:
    if not SALESFORCE_INSTANCE_URL or not SALESFORCE_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "SALESFORCE_INSTANCE_URL and SALESFORCE_ACCESS_TOKEN must be set in .env"})
    try:
        import requests
        url = f"{_base_url()}/query"
        params = {"q": soql_query}
        resp = requests.get(url, headers=_headers(), params=params, timeout=20)
        if resp.status_code == 200:
            data = resp.json()
            records = data.get("records", [])
            # Strip attributes metadata for cleaner output
            for r in records:
                r.pop("attributes", None)
            return json.dumps({
                "status": "success",
                "totalSize": data.get("totalSize", 0),
                "done": data.get("done", True),
                "records": records,
            })
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_record(sobject: str, data_json: str) -> str:
    if not SALESFORCE_INSTANCE_URL or not SALESFORCE_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "SALESFORCE_INSTANCE_URL and SALESFORCE_ACCESS_TOKEN must be set in .env"})
    try:
        import requests
        record_data = json.loads(data_json) if isinstance(data_json, str) else data_json
        url = f"{_base_url()}/sobjects/{sobject}"
        resp = requests.post(url, headers=_headers(), json=record_data, timeout=15)
        if resp.status_code in (200, 201):
            data = resp.json()
            return json.dumps({
                "status": "created",
                "id": data.get("id"),
                "sobject": sobject,
                "success": data.get("success", True),
            })
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid JSON in data_json: {str(e)}"})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def update_record(sobject: str, record_id: str, data_json: str) -> str:
    if not SALESFORCE_INSTANCE_URL or not SALESFORCE_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "SALESFORCE_INSTANCE_URL and SALESFORCE_ACCESS_TOKEN must be set in .env"})
    try:
        import requests
        record_data = json.loads(data_json) if isinstance(data_json, str) else data_json
        url = f"{_base_url()}/sobjects/{sobject}/{record_id}"
        resp = requests.patch(url, headers=_headers(), json=record_data, timeout=15)
        if resp.status_code in (200, 204):
            return json.dumps({
                "status": "updated",
                "sobject": sobject,
                "record_id": record_id,
            })
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid JSON in data_json: {str(e)}"})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_objects() -> str:
    if not SALESFORCE_INSTANCE_URL or not SALESFORCE_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "SALESFORCE_INSTANCE_URL and SALESFORCE_ACCESS_TOKEN must be set in .env"})
    try:
        import requests
        url = f"{_base_url()}/sobjects"
        resp = requests.get(url, headers=_headers(), timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            objects = [
                {"name": o.get("name"), "label": o.get("label"), "queryable": o.get("queryable", False)}
                for o in data.get("sobjects", [])
                if o.get("queryable")
            ]
            return json.dumps({"status": "success", "count": len(objects), "objects": objects})
        return json.dumps({"status": "error", "http_status": resp.status_code, "error": resp.text})
    except ImportError:
        return json.dumps({"status": "error", "error": "requests not installed. Run: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


SALESFORCE_TOOL_DEFS = [
    {"type": "function", "function": {"name": "salesforce_query", "description": "Execute a SOQL query against Salesforce.", "parameters": {"type": "object", "properties": {"soql_query": {"type": "string", "description": "SOQL query string (e.g. SELECT Id, Name FROM Account LIMIT 10)"}}, "required": ["soql_query"]}}},
    {"type": "function", "function": {"name": "salesforce_create_record", "description": "Create a new record in a Salesforce object.", "parameters": {"type": "object", "properties": {"sobject": {"type": "string", "description": "Salesforce object type (e.g. Account, Contact, Opportunity)"}, "data_json": {"type": "string", "description": "JSON string of field values (e.g. {\"Name\": \"Acme Corp\"})"}}, "required": ["sobject", "data_json"]}}},
    {"type": "function", "function": {"name": "salesforce_update_record", "description": "Update an existing Salesforce record by ID.", "parameters": {"type": "object", "properties": {"sobject": {"type": "string", "description": "Salesforce object type"}, "record_id": {"type": "string", "description": "The 18-character Salesforce record ID"}, "data_json": {"type": "string", "description": "JSON string of field values to update"}}, "required": ["sobject", "record_id", "data_json"]}}},
    {"type": "function", "function": {"name": "salesforce_list_objects", "description": "List all queryable Salesforce objects (sObjects).", "parameters": {"type": "object", "properties": {}}}},
]

_DISPATCH = {
    "salesforce_query": lambda a: query_salesforce(a["soql_query"]),
    "salesforce_create_record": lambda a: create_record(a["sobject"], a["data_json"]),
    "salesforce_update_record": lambda a: update_record(a["sobject"], a["record_id"], a["data_json"]),
    "salesforce_list_objects": lambda a: list_objects(),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
