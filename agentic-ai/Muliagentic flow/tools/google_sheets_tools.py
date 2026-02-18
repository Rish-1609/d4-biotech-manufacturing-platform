"""
Google Sheets integration tools - Read, write, create sheets and list tabs.
Requires GOOGLE_SERVICE_ACCOUNT_JSON (path to service account JSON file) in .env
read_sheet also loads data into data_store as a pandas DataFrame.
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

GOOGLE_SERVICE_ACCOUNT_JSON = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "")


def _get_gspread_client():
    """Return an authorised gspread client using service account credentials."""
    import gspread
    from google.oauth2.service_account import Credentials

    SCOPES = [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/drive",
    ]
    creds = Credentials.from_service_account_file(GOOGLE_SERVICE_ACCOUNT_JSON, scopes=SCOPES)
    return gspread.authorize(creds)


def read_sheet(spreadsheet_id: str, range_name: str = "Sheet1") -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        gc = _get_gspread_client()
        sh = gc.open_by_key(spreadsheet_id)
        worksheet = sh.worksheet(range_name)
        records = worksheet.get_all_records()

        # Also load into data_store as a pandas DataFrame
        try:
            import pandas as pd
            import data_store
            df = pd.DataFrame(records)
            store_key = f"gsheet_{spreadsheet_id}_{range_name}".replace(" ", "_")
            data_store.uploaded_data[store_key] = df
        except ImportError:
            pass  # pandas or data_store not available; skip DataFrame caching
        except Exception:
            pass  # non-critical, continue

        return json.dumps({
            "status": "success",
            "spreadsheet_id": spreadsheet_id,
            "sheet": range_name,
            "row_count": len(records),
            "columns": list(records[0].keys()) if records else [],
            "data": records,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "gspread or google-auth not installed. Run: pip install gspread google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def write_sheet(spreadsheet_id: str, range_name: str, values_json: str) -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        values = json.loads(values_json) if isinstance(values_json, str) else values_json
        if not isinstance(values, list):
            return json.dumps({"status": "error", "error": "values_json must be a JSON array of arrays, e.g. [[\"A\",\"B\"],[1,2]]"})

        gc = _get_gspread_client()
        sh = gc.open_by_key(spreadsheet_id)
        worksheet = sh.worksheet(range_name)
        worksheet.update(values, value_input_option="USER_ENTERED")
        return json.dumps({
            "status": "written",
            "spreadsheet_id": spreadsheet_id,
            "sheet": range_name,
            "rows_written": len(values),
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "gspread or google-auth not installed. Run: pip install gspread google-auth"})
    except json.JSONDecodeError:
        return json.dumps({"status": "error", "error": "values_json is not valid JSON"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_sheet(title: str) -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        gc = _get_gspread_client()
        sh = gc.create(title)
        return json.dumps({
            "status": "created",
            "spreadsheet_id": sh.id,
            "title": sh.title,
            "url": sh.url,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "gspread or google-auth not installed. Run: pip install gspread google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_sheets(spreadsheet_id: str) -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        gc = _get_gspread_client()
        sh = gc.open_by_key(spreadsheet_id)
        sheets = []
        for ws in sh.worksheets():
            sheets.append({
                "title": ws.title,
                "id": ws.id,
                "row_count": ws.row_count,
                "col_count": ws.col_count,
            })
        return json.dumps({
            "status": "success",
            "spreadsheet_id": spreadsheet_id,
            "sheet_count": len(sheets),
            "sheets": sheets,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "gspread or google-auth not installed. Run: pip install gspread google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


GSHEETS_TOOL_DEFS = [
    {"type": "function", "function": {"name": "gsheets_read_sheet", "description": "Read all rows from a Google Sheets worksheet. Data is also cached as a pandas DataFrame in data_store.", "parameters": {"type": "object", "properties": {"spreadsheet_id": {"type": "string", "description": "Google Sheets spreadsheet ID"}, "range_name": {"type": "string", "description": "Worksheet/tab name (default 'Sheet1')"}}, "required": ["spreadsheet_id"]}}},
    {"type": "function", "function": {"name": "gsheets_write_sheet", "description": "Write rows of data to a Google Sheets worksheet.", "parameters": {"type": "object", "properties": {"spreadsheet_id": {"type": "string", "description": "Google Sheets spreadsheet ID"}, "range_name": {"type": "string", "description": "Worksheet/tab name to write to"}, "values_json": {"type": "string", "description": "JSON array of arrays, e.g. [[\"Name\",\"Age\"],[\"Alice\",30]]"}}, "required": ["spreadsheet_id", "range_name", "values_json"]}}},
    {"type": "function", "function": {"name": "gsheets_create_sheet", "description": "Create a new Google Sheets spreadsheet.", "parameters": {"type": "object", "properties": {"title": {"type": "string", "description": "Title for the new spreadsheet"}}, "required": ["title"]}}},
    {"type": "function", "function": {"name": "gsheets_list_sheets", "description": "List all worksheets/tabs in a Google Sheets spreadsheet.", "parameters": {"type": "object", "properties": {"spreadsheet_id": {"type": "string", "description": "Google Sheets spreadsheet ID"}}, "required": ["spreadsheet_id"]}}},
]

_DISPATCH = {
    "gsheets_read_sheet": lambda a: read_sheet(a["spreadsheet_id"], a.get("range_name", "Sheet1")),
    "gsheets_write_sheet": lambda a: write_sheet(a["spreadsheet_id"], a["range_name"], a["values_json"]),
    "gsheets_create_sheet": lambda a: create_sheet(a["title"]),
    "gsheets_list_sheets": lambda a: list_sheets(a["spreadsheet_id"]),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
