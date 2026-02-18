"""
Google Drive integration tools - List, upload, download files and create folders.
Requires GOOGLE_SERVICE_ACCOUNT_JSON (path to service account JSON file) in .env
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

GOOGLE_SERVICE_ACCOUNT_JSON = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON", "")


def _get_drive_service():
    """Build and return an authenticated Google Drive v3 service."""
    from google.oauth2.service_account import Credentials
    from googleapiclient.discovery import build

    SCOPES = ["https://www.googleapis.com/auth/drive"]
    creds = Credentials.from_service_account_file(GOOGLE_SERVICE_ACCOUNT_JSON, scopes=SCOPES)
    return build("drive", "v3", credentials=creds)


def list_files(query: str = "", max_results: int = 20) -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        service = _get_drive_service()
        q = query if query else None
        results = service.files().list(
            q=q,
            pageSize=max_results,
            fields="files(id, name, mimeType, size, modifiedTime, parents)",
        ).execute()
        files = []
        for f in results.get("files", []):
            files.append({
                "id": f.get("id"),
                "name": f.get("name"),
                "mimeType": f.get("mimeType"),
                "size": f.get("size", "0"),
                "modifiedTime": f.get("modifiedTime", ""),
                "parents": f.get("parents", []),
            })
        return json.dumps({"status": "success", "count": len(files), "files": files})
    except ImportError:
        return json.dumps({"status": "error", "error": "google-api-python-client or google-auth not installed. Run: pip install google-api-python-client google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def upload_file(local_path: str, folder_id: str = "root", mime_type: str = "") -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    if not os.path.isfile(local_path):
        return json.dumps({"status": "error", "error": f"Local file not found: {local_path}"})
    try:
        from googleapiclient.http import MediaFileUpload
        import mimetypes

        service = _get_drive_service()
        file_name = os.path.basename(local_path)
        resolved_mime = mime_type or mimetypes.guess_type(local_path)[0] or "application/octet-stream"

        file_metadata = {"name": file_name, "parents": [folder_id]}
        media = MediaFileUpload(local_path, mimetype=resolved_mime)
        created = service.files().create(
            body=file_metadata, media_body=media, fields="id, name, mimeType, size"
        ).execute()
        return json.dumps({
            "status": "uploaded",
            "id": created.get("id"),
            "name": created.get("name"),
            "mimeType": created.get("mimeType"),
            "size": created.get("size", "0"),
            "folder_id": folder_id,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "google-api-python-client or google-auth not installed. Run: pip install google-api-python-client google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def download_file(file_id: str, output_path: str = "") -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        from googleapiclient.http import MediaIoBaseDownload
        import io

        service = _get_drive_service()
        # Get file metadata for the name
        meta = service.files().get(fileId=file_id, fields="name, size").execute()
        dest = output_path or meta.get("name", file_id)

        request = service.files().get_media(fileId=file_id)
        with io.FileIO(dest, "wb") as fh:
            downloader = MediaIoBaseDownload(fh, request)
            done = False
            while not done:
                _, done = downloader.next_chunk()

        return json.dumps({
            "status": "downloaded",
            "file_id": file_id,
            "name": meta.get("name", ""),
            "local_path": os.path.abspath(dest),
            "size_bytes": os.path.getsize(dest),
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "google-api-python-client or google-auth not installed. Run: pip install google-api-python-client google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def create_folder(name: str, parent_id: str = "root") -> str:
    if not GOOGLE_SERVICE_ACCOUNT_JSON:
        return json.dumps({"status": "error", "error": "GOOGLE_SERVICE_ACCOUNT_JSON not set in .env"})
    if not os.path.isfile(GOOGLE_SERVICE_ACCOUNT_JSON):
        return json.dumps({"status": "error", "error": f"Service account file not found: {GOOGLE_SERVICE_ACCOUNT_JSON}"})
    try:
        service = _get_drive_service()
        file_metadata = {
            "name": name,
            "mimeType": "application/vnd.google-apps.folder",
            "parents": [parent_id],
        }
        folder = service.files().create(body=file_metadata, fields="id, name").execute()
        return json.dumps({
            "status": "created",
            "id": folder.get("id"),
            "name": folder.get("name"),
            "parent_id": parent_id,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "google-api-python-client or google-auth not installed. Run: pip install google-api-python-client google-auth"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


GDRIVE_TOOL_DEFS = [
    {"type": "function", "function": {"name": "gdrive_list_files", "description": "List files in Google Drive, optionally filtered by a search query.", "parameters": {"type": "object", "properties": {"query": {"type": "string", "description": "Google Drive search query (e.g. \"name contains 'report'\")"}, "max_results": {"type": "integer", "description": "Maximum number of files to return (default 20)"}}}}},
    {"type": "function", "function": {"name": "gdrive_upload_file", "description": "Upload a local file to Google Drive.", "parameters": {"type": "object", "properties": {"local_path": {"type": "string", "description": "Absolute path to the local file to upload"}, "folder_id": {"type": "string", "description": "Destination folder ID in Drive (default 'root')"}, "mime_type": {"type": "string", "description": "MIME type override (auto-detected if empty)"}}, "required": ["local_path"]}}},
    {"type": "function", "function": {"name": "gdrive_download_file", "description": "Download a file from Google Drive to the local filesystem.", "parameters": {"type": "object", "properties": {"file_id": {"type": "string", "description": "Google Drive file ID"}, "output_path": {"type": "string", "description": "Local destination path (defaults to original filename)"}}, "required": ["file_id"]}}},
    {"type": "function", "function": {"name": "gdrive_create_folder", "description": "Create a new folder in Google Drive.", "parameters": {"type": "object", "properties": {"name": {"type": "string", "description": "Folder name"}, "parent_id": {"type": "string", "description": "Parent folder ID (default 'root')"}}, "required": ["name"]}}},
]

_DISPATCH = {
    "gdrive_list_files": lambda a: list_files(a.get("query", ""), a.get("max_results", 20)),
    "gdrive_upload_file": lambda a: upload_file(a["local_path"], a.get("folder_id", "root"), a.get("mime_type", "")),
    "gdrive_download_file": lambda a: download_file(a["file_id"], a.get("output_path", "")),
    "gdrive_create_folder": lambda a: create_folder(a["name"], a.get("parent_id", "root")),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
