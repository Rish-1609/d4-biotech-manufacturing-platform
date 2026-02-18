"""
Tool definitions for the Pinecone Agent.
Connects via pinecone-client.
Requires: PINECONE_API_KEY, PINECONE_ENVIRONMENT, PINECONE_INDEX in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_client():
    """Get Pinecone client from env vars. Returns (pc, error_str)."""
    try:
        from pinecone import Pinecone
    except ImportError:
        return None, "pinecone-client not installed. Run: pip install pinecone-client"

    api_key = os.getenv("PINECONE_API_KEY", "")
    if not api_key:
        return None, "PINECONE_API_KEY not configured in .env"
    try:
        pc = Pinecone(api_key=api_key)
        return pc, None
    except Exception as e:
        return None, f"Pinecone client init failed: {e}"


def _get_index(pc=None):
    """Get the default Pinecone index. Returns (index, error_str)."""
    if pc is None:
        pc, err = _get_client()
        if err:
            return None, err
    index_name = os.getenv("PINECONE_INDEX", "")
    if not index_name:
        return None, "PINECONE_INDEX not configured in .env"
    try:
        index = pc.Index(index_name)
        return index, None
    except Exception as e:
        return None, f"Failed to connect to Pinecone index '{index_name}': {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def pinecone_list_indexes() -> str:
    pc, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        indexes = pc.list_indexes()
        info = []
        for idx in indexes:
            info.append({
                "name": idx.name if hasattr(idx, "name") else str(idx),
                "dimension": getattr(idx, "dimension", None),
                "metric": getattr(idx, "metric", None),
                "host": getattr(idx, "host", None),
            })
        return json.dumps({"status": "success", "indexes": info, "count": len(info)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def pinecone_describe_index(index_name: str = "") -> str:
    pc, err = _get_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    name = index_name or os.getenv("PINECONE_INDEX", "")
    if not name:
        return json.dumps({"status": "error", "error": "No index name provided and PINECONE_INDEX not set."})
    try:
        desc = pc.describe_index(name)
        info = {
            "name": desc.name if hasattr(desc, "name") else name,
            "dimension": getattr(desc, "dimension", None),
            "metric": getattr(desc, "metric", None),
            "host": getattr(desc, "host", None),
            "status": str(getattr(desc, "status", None)),
        }
        # Try to get index stats
        try:
            index = pc.Index(name)
            stats = index.describe_index_stats()
            info["total_vector_count"] = getattr(stats, "total_vector_count", None)
            info["namespaces"] = {k: {"vector_count": v.vector_count}
                                  for k, v in getattr(stats, "namespaces", {}).items()}
        except Exception:
            pass
        return json.dumps({"status": "success", "index": info}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def pinecone_upsert_vectors(vectors_json: str, namespace: str = "") -> str:
    index, err = _get_index()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        vectors = json.loads(vectors_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid vectors JSON: {e}"})
    if not isinstance(vectors, list):
        return json.dumps({"status": "error", "error": "vectors_json must be a JSON array of vectors."})
    try:
        # vectors should be [{"id": "...", "values": [...], "metadata": {...}}, ...]
        result = index.upsert(vectors=vectors, namespace=namespace or "")
        return json.dumps({"status": "success",
                           "upserted_count": getattr(result, "upserted_count", len(vectors)),
                           "namespace": namespace or "(default)"}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def pinecone_query_vectors(vector_json: str, top_k: int = 10,
                           namespace: str = "", filter_json: str = "") -> str:
    index, err = _get_index()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        vector = json.loads(vector_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid vector JSON: {e}"})

    query_filter = None
    if filter_json:
        try:
            query_filter = json.loads(filter_json)
        except json.JSONDecodeError as e:
            return json.dumps({"status": "error", "error": f"Invalid filter JSON: {e}"})

    try:
        kwargs = {
            "vector": vector,
            "top_k": top_k,
            "include_metadata": True,
            "include_values": False,
        }
        if namespace:
            kwargs["namespace"] = namespace
        if query_filter:
            kwargs["filter"] = query_filter

        result = index.query(**kwargs)
        matches = []
        for m in getattr(result, "matches", []):
            matches.append({
                "id": m.id,
                "score": m.score,
                "metadata": dict(m.metadata) if m.metadata else {},
            })
        return json.dumps({"status": "success", "matches": matches,
                           "count": len(matches), "namespace": namespace or "(default)"}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

PINECONE_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "pinecone_list_indexes",
        "description": "List all Pinecone indexes in the configured environment.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "pinecone_describe_index",
        "description": "Describe a Pinecone index including stats, dimension, and namespaces.",
        "parameters": {"type": "object", "properties": {
            "index_name": {"type": "string", "description": "Index name (optional, uses PINECONE_INDEX default)"}
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "pinecone_upsert_vectors",
        "description": "Upsert vectors into the configured Pinecone index.",
        "parameters": {"type": "object", "properties": {
            "vectors_json": {"type": "string", "description": "JSON array of vectors: [{\"id\": \"...\", \"values\": [...], \"metadata\": {...}}, ...]"},
            "namespace": {"type": "string", "description": "Pinecone namespace (optional, default: empty)"}
        }, "required": ["vectors_json"]}}},
    {"type": "function", "function": {
        "name": "pinecone_query_vectors",
        "description": "Query the Pinecone index with a vector to find nearest neighbors.",
        "parameters": {"type": "object", "properties": {
            "vector_json": {"type": "string", "description": "Query vector as JSON array of floats"},
            "top_k": {"type": "integer", "description": "Number of results to return (default 10)"},
            "namespace": {"type": "string", "description": "Pinecone namespace (optional)"},
            "filter_json": {"type": "string", "description": "Metadata filter as JSON object (optional)"}
        }, "required": ["vector_json"]}}},
]

_DISPATCH = {
    "pinecone_list_indexes": lambda a: pinecone_list_indexes(),
    "pinecone_describe_index": lambda a: pinecone_describe_index(a.get("index_name", "")),
    "pinecone_upsert_vectors": lambda a: pinecone_upsert_vectors(a["vectors_json"], a.get("namespace", "")),
    "pinecone_query_vectors": lambda a: pinecone_query_vectors(a["vector_json"], a.get("top_k", 10), a.get("namespace", ""), a.get("filter_json", "")),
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
