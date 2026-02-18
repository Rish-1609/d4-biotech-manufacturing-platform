"""
Dropbox integration tools - List files, upload, download, and get shared links.
Requires DROPBOX_ACCESS_TOKEN in .env
Optional dependency: dropbox SDK (pip install dropbox)
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

DROPBOX_ACCESS_TOKEN = os.getenv("DROPBOX_ACCESS_TOKEN", "")


def _get_dbx():
    """Return an authenticated Dropbox client."""
    import dropbox
    return dropbox.Dropbox(DROPBOX_ACCESS_TOKEN)


def list_files(path: str = "", limit: int = 50) -> str:
    if not DROPBOX_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "DROPBOX_ACCESS_TOKEN not set in .env"})
    try:
        import dropbox
        dbx = _get_dbx()
        folder_path = path if path else ""
        result = dbx.files_list_folder(folder_path, limit=limit)
        files = []
        for entry in result.entries:
            info = {
                "name": entry.name,
                "path": entry.path_display,
                "type": entry.__class__.__name__,
            }
            if isinstance(entry, dropbox.files.FileMetadata):
                info["size"] = entry.size
                info["modified"] = entry.client_modified.isoformat() if entry.client_modified else ""
                info["content_hash"] = entry.content_hash or ""
            files.append(info)
        return json.dumps({
            "status": "success",
            "path": folder_path or "/",
            "count": len(files),
            "files": files,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "dropbox SDK not installed. Run: pip install dropbox"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def upload_file(local_path: str, dropbox_path: str) -> str:
    if not DROPBOX_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "DROPBOX_ACCESS_TOKEN not set in .env"})
    if not os.path.isfile(local_path):
        return json.dumps({"status": "error", "error": f"Local file not found: {local_path}"})
    try:
        import dropbox
        dbx = _get_dbx()
        with open(local_path, "rb") as f:
            meta = dbx.files_upload(
                f.read(),
                dropbox_path,
                mode=dropbox.files.WriteMode.overwrite,
            )
        return json.dumps({
            "status": "uploaded",
            "name": meta.name,
            "dropbox_path": meta.path_display,
            "size_bytes": meta.size,
            "content_hash": meta.content_hash or "",
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "dropbox SDK not installed. Run: pip install dropbox"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def download_file(dropbox_path: str, local_path: str = "") -> str:
    if not DROPBOX_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "DROPBOX_ACCESS_TOKEN not set in .env"})
    try:
        import dropbox
        dbx = _get_dbx()
        dest = local_path or os.path.basename(dropbox_path)
        meta, response = dbx.files_download(dropbox_path)
        with open(dest, "wb") as f:
            f.write(response.content)
        return json.dumps({
            "status": "downloaded",
            "dropbox_path": meta.path_display,
            "local_path": os.path.abspath(dest),
            "size_bytes": os.path.getsize(dest),
            "name": meta.name,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "dropbox SDK not installed. Run: pip install dropbox"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_shared_link(dropbox_path: str) -> str:
    if not DROPBOX_ACCESS_TOKEN:
        return json.dumps({"status": "error", "error": "DROPBOX_ACCESS_TOKEN not set in .env"})
    try:
        import dropbox
        dbx = _get_dbx()
        # Check for existing shared links first
        existing = dbx.sharing_list_shared_links(path=dropbox_path, direct_only=True)
        if existing.links:
            link = existing.links[0]
            return json.dumps({
                "status": "success",
                "dropbox_path": dropbox_path,
                "shared_url": link.url,
                "link_id": link.id,
                "existing": True,
            })
        # Create a new shared link
        settings = dropbox.sharing.SharedLinkSettings(
            requested_visibility=dropbox.sharing.RequestedVisibility.public
        )
        link = dbx.sharing_create_shared_link_with_settings(dropbox_path, settings)
        return json.dumps({
            "status": "success",
            "dropbox_path": dropbox_path,
            "shared_url": link.url,
            "link_id": link.id,
            "existing": False,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "dropbox SDK not installed. Run: pip install dropbox"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


DROPBOX_TOOL_DEFS = [
    {"type": "function", "function": {"name": "dropbox_list_files", "description": "List files and folders in a Dropbox directory.", "parameters": {"type": "object", "properties": {"path": {"type": "string", "description": "Dropbox folder path (empty string or '/' for root)"}, "limit": {"type": "integer", "description": "Maximum number of entries to return (default 50)"}}}}},
    {"type": "function", "function": {"name": "dropbox_upload_file", "description": "Upload a local file to Dropbox (overwrites if exists).", "parameters": {"type": "object", "properties": {"local_path": {"type": "string", "description": "Absolute path to the local file to upload"}, "dropbox_path": {"type": "string", "description": "Destination path in Dropbox (e.g. '/reports/data.csv')"}}, "required": ["local_path", "dropbox_path"]}}},
    {"type": "function", "function": {"name": "dropbox_download_file", "description": "Download a file from Dropbox to the local filesystem.", "parameters": {"type": "object", "properties": {"dropbox_path": {"type": "string", "description": "Dropbox file path to download"}, "local_path": {"type": "string", "description": "Local destination path (defaults to filename from Dropbox path)"}}, "required": ["dropbox_path"]}}},
    {"type": "function", "function": {"name": "dropbox_get_shared_link", "description": "Get or create a public shared link for a Dropbox file.", "parameters": {"type": "object", "properties": {"dropbox_path": {"type": "string", "description": "Dropbox file path to share"}}, "required": ["dropbox_path"]}}},
]

_DISPATCH = {
    "dropbox_list_files": lambda a: list_files(a.get("path", ""), a.get("limit", 50)),
    "dropbox_upload_file": lambda a: upload_file(a["local_path"], a["dropbox_path"]),
    "dropbox_download_file": lambda a: download_file(a["dropbox_path"], a.get("local_path", "")),
    "dropbox_get_shared_link": lambda a: get_shared_link(a["dropbox_path"]),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
