"""
AWS S3 integration tools - List, upload, download objects and generate presigned URLs.
Requires AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET in .env
Optional: AWS_REGION (default us-east-1)
"""
import os, json
from dotenv import load_dotenv
load_dotenv()

AWS_ACCESS_KEY_ID = os.getenv("AWS_ACCESS_KEY_ID", "")
AWS_SECRET_ACCESS_KEY = os.getenv("AWS_SECRET_ACCESS_KEY", "")
AWS_S3_BUCKET = os.getenv("AWS_S3_BUCKET", "")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")


def _get_s3_client():
    """Return a boto3 S3 client configured from env vars."""
    import boto3
    return boto3.client(
        "s3",
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION,
    )


def list_objects(prefix: str = "", max_keys: int = 50) -> str:
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY:
        return json.dumps({"status": "error", "error": "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY not set in .env"})
    if not AWS_S3_BUCKET:
        return json.dumps({"status": "error", "error": "AWS_S3_BUCKET not set in .env"})
    try:
        s3 = _get_s3_client()
        params = {"Bucket": AWS_S3_BUCKET, "MaxKeys": max_keys}
        if prefix:
            params["Prefix"] = prefix
        resp = s3.list_objects_v2(**params)
        objects = []
        for obj in resp.get("Contents", []):
            objects.append({
                "key": obj["Key"],
                "size": obj["Size"],
                "last_modified": obj["LastModified"].isoformat(),
            })
        return json.dumps({
            "status": "success",
            "bucket": AWS_S3_BUCKET,
            "prefix": prefix,
            "count": len(objects),
            "objects": objects,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "boto3 not installed. Run: pip install boto3"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def upload_file(local_path: str, s3_key: str) -> str:
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY:
        return json.dumps({"status": "error", "error": "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY not set in .env"})
    if not AWS_S3_BUCKET:
        return json.dumps({"status": "error", "error": "AWS_S3_BUCKET not set in .env"})
    if not os.path.isfile(local_path):
        return json.dumps({"status": "error", "error": f"Local file not found: {local_path}"})
    try:
        s3 = _get_s3_client()
        s3.upload_file(local_path, AWS_S3_BUCKET, s3_key)
        return json.dumps({
            "status": "uploaded",
            "bucket": AWS_S3_BUCKET,
            "s3_key": s3_key,
            "local_path": local_path,
            "size_bytes": os.path.getsize(local_path),
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "boto3 not installed. Run: pip install boto3"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def download_file(s3_key: str, local_path: str = "") -> str:
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY:
        return json.dumps({"status": "error", "error": "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY not set in .env"})
    if not AWS_S3_BUCKET:
        return json.dumps({"status": "error", "error": "AWS_S3_BUCKET not set in .env"})
    try:
        s3 = _get_s3_client()
        dest = local_path or os.path.basename(s3_key)
        s3.download_file(AWS_S3_BUCKET, s3_key, dest)
        return json.dumps({
            "status": "downloaded",
            "bucket": AWS_S3_BUCKET,
            "s3_key": s3_key,
            "local_path": os.path.abspath(dest),
            "size_bytes": os.path.getsize(dest),
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "boto3 not installed. Run: pip install boto3"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_presigned_url(s3_key: str, expires_in: int = 3600) -> str:
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY:
        return json.dumps({"status": "error", "error": "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY not set in .env"})
    if not AWS_S3_BUCKET:
        return json.dumps({"status": "error", "error": "AWS_S3_BUCKET not set in .env"})
    try:
        s3 = _get_s3_client()
        url = s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": AWS_S3_BUCKET, "Key": s3_key},
            ExpiresIn=expires_in,
        )
        return json.dumps({
            "status": "success",
            "bucket": AWS_S3_BUCKET,
            "s3_key": s3_key,
            "presigned_url": url,
            "expires_in_seconds": expires_in,
        })
    except ImportError:
        return json.dumps({"status": "error", "error": "boto3 not installed. Run: pip install boto3"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


S3_TOOL_DEFS = [
    {"type": "function", "function": {"name": "s3_list_objects", "description": "List objects in the configured AWS S3 bucket, optionally filtered by prefix.", "parameters": {"type": "object", "properties": {"prefix": {"type": "string", "description": "Key prefix to filter objects (default empty = all)"}, "max_keys": {"type": "integer", "description": "Maximum number of objects to return (default 50)"}}}}},
    {"type": "function", "function": {"name": "s3_upload_file", "description": "Upload a local file to the configured AWS S3 bucket.", "parameters": {"type": "object", "properties": {"local_path": {"type": "string", "description": "Absolute path to the local file to upload"}, "s3_key": {"type": "string", "description": "Destination key (path) in S3"}}, "required": ["local_path", "s3_key"]}}},
    {"type": "function", "function": {"name": "s3_download_file", "description": "Download a file from S3 to the local filesystem.", "parameters": {"type": "object", "properties": {"s3_key": {"type": "string", "description": "S3 object key to download"}, "local_path": {"type": "string", "description": "Local destination path (defaults to filename from key)"}}, "required": ["s3_key"]}}},
    {"type": "function", "function": {"name": "s3_get_presigned_url", "description": "Generate a temporary presigned URL for an S3 object.", "parameters": {"type": "object", "properties": {"s3_key": {"type": "string", "description": "S3 object key"}, "expires_in": {"type": "integer", "description": "URL expiration time in seconds (default 3600)"}}, "required": ["s3_key"]}}},
]

_DISPATCH = {
    "s3_list_objects": lambda a: list_objects(a.get("prefix", ""), a.get("max_keys", 50)),
    "s3_upload_file": lambda a: upload_file(a["local_path"], a["s3_key"]),
    "s3_download_file": lambda a: download_file(a["s3_key"], a.get("local_path", "")),
    "s3_get_presigned_url": lambda a: get_presigned_url(a["s3_key"], a.get("expires_in", 3600)),
}


def handle_tool_call(tc) -> str:
    args = json.loads(tc.function.arguments or "{}")
    fn = _DISPATCH.get(tc.function.name)
    return fn(args) if fn else json.dumps({"error": f"Unknown tool: {tc.function.name}"})


def create_tool_response(tc, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tc.id, "content": result}
