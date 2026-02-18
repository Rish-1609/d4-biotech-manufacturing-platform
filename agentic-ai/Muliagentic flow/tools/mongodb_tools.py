"""
Tool definitions for the MongoDB Agent.
Connects via pymongo.
Requires: MONGODB_URI (default mongodb://localhost:27017), MONGODB_DATABASE in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_database():
    """Get MongoDB database handle from env vars. Returns (db, error_str)."""
    try:
        from pymongo import MongoClient
    except ImportError:
        return None, "pymongo not installed. Run: pip install pymongo"

    uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    database = os.getenv("MONGODB_DATABASE", "")
    if not database:
        return None, (
            "MongoDB database not configured. Set MONGODB_DATABASE in .env"
        )
    try:
        client = MongoClient(uri, serverSelectionTimeoutMS=5000)
        client.server_info()  # force connection check
        db = client[database]
        return db, None
    except Exception as e:
        return None, f"MongoDB connection failed: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def mongodb_list_collections() -> str:
    db, err = _get_database()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        collections = db.list_collection_names()
        info = []
        for c in collections:
            stats = db[c].estimated_document_count()
            info.append({"name": c, "estimated_documents": stats})
        return json.dumps({"status": "success", "collections": info,
                           "count": len(info), "database": db.name})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mongodb_find_documents(collection: str, query_json: str = "{}", limit: int = 20) -> str:
    db, err = _get_database()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        query = json.loads(query_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid query JSON: {e}"})
    try:
        cursor = db[collection].find(query).limit(limit)
        docs = []
        for doc in cursor:
            doc["_id"] = str(doc["_id"])  # ObjectId → str
            docs.append(doc)

        # Try to load into data_store as pandas DataFrame
        try:
            import pandas as pd
            import data_store
            if docs:
                df = pd.DataFrame(docs)
                ds_name = f"mongodb_{collection}"
                data_store.store_dataset(ds_name, df, source=f"mongodb:{collection}")
        except Exception:
            pass

        return json.dumps({"status": "success", "collection": collection,
                           "row_count": len(docs), "data": docs}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mongodb_insert_document(collection: str, document_json: str) -> str:
    db, err = _get_database()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        document = json.loads(document_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid document JSON: {e}"})
    try:
        if isinstance(document, list):
            result = db[collection].insert_many(document)
            return json.dumps({"status": "success", "collection": collection,
                               "inserted_count": len(result.inserted_ids),
                               "inserted_ids": [str(i) for i in result.inserted_ids]})
        else:
            result = db[collection].insert_one(document)
            return json.dumps({"status": "success", "collection": collection,
                               "inserted_id": str(result.inserted_id)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mongodb_aggregate(collection: str, pipeline_json: str) -> str:
    db, err = _get_database()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        pipeline = json.loads(pipeline_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid pipeline JSON: {e}"})
    if not isinstance(pipeline, list):
        return json.dumps({"status": "error", "error": "Pipeline must be a JSON array of stages."})
    try:
        cursor = db[collection].aggregate(pipeline)
        results = []
        for doc in cursor:
            if "_id" in doc:
                doc["_id"] = str(doc["_id"])
            results.append(doc)

        # Try to load into data_store
        try:
            import pandas as pd
            import data_store
            if results:
                df = pd.DataFrame(results)
                ds_name = f"mongodb_{collection}_agg"
                data_store.store_dataset(ds_name, df, source=f"mongodb:aggregate({collection})")
        except Exception:
            pass

        return json.dumps({"status": "success", "collection": collection,
                           "row_count": len(results), "data": results[:50]}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

MONGODB_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "mongodb_list_collections",
        "description": "List all collections in the configured MongoDB database.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "mongodb_find_documents",
        "description": "Find documents in a MongoDB collection with an optional query filter.",
        "parameters": {"type": "object", "properties": {
            "collection": {"type": "string", "description": "Collection name"},
            "query_json": {"type": "string", "description": "MongoDB query as JSON string (default: '{}')"},
            "limit": {"type": "integer", "description": "Max documents to return (default 20)"}
        }, "required": ["collection"]}}},
    {"type": "function", "function": {
        "name": "mongodb_insert_document",
        "description": "Insert one or more documents into a MongoDB collection.",
        "parameters": {"type": "object", "properties": {
            "collection": {"type": "string", "description": "Collection name"},
            "document_json": {"type": "string", "description": "Document(s) as JSON string. Single object or array of objects."}
        }, "required": ["collection", "document_json"]}}},
    {"type": "function", "function": {
        "name": "mongodb_aggregate",
        "description": "Run an aggregation pipeline on a MongoDB collection.",
        "parameters": {"type": "object", "properties": {
            "collection": {"type": "string", "description": "Collection name"},
            "pipeline_json": {"type": "string", "description": "Aggregation pipeline as JSON array string"}
        }, "required": ["collection", "pipeline_json"]}}},
]

_DISPATCH = {
    "mongodb_list_collections": lambda a: mongodb_list_collections(),
    "mongodb_find_documents": lambda a: mongodb_find_documents(a["collection"], a.get("query_json", "{}"), a.get("limit", 20)),
    "mongodb_insert_document": lambda a: mongodb_insert_document(a["collection"], a["document_json"]),
    "mongodb_aggregate": lambda a: mongodb_aggregate(a["collection"], a["pipeline_json"]),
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
