"""
Tool definitions for the OPC-UA Agent.
Connects to OPC-UA industrial automation servers for reading/writing nodes, browsing, subscriptions.
Requires: OPCUA_SERVER_URL in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_opcua_client():
    """Get OPC-UA client. Returns (client, error_str). Does not auto-connect."""
    try:
        from opcua import Client
    except ImportError:
        return None, "opcua not installed. Run: pip install opcua"

    server_url = os.getenv("OPCUA_SERVER_URL", "")
    if not server_url:
        return None, "OPCUA_SERVER_URL not configured in .env (e.g. opc.tcp://localhost:4840)"

    client = Client(server_url)
    return client, None


# ─── Tool functions ──────────────────────────────────────────────────

def opcua_read_node(node_id: str) -> str:
    """Read the value of an OPC-UA node."""
    client, err = _get_opcua_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        client.connect()
        node = client.get_node(node_id)
        value = node.get_value()
        data_type = str(node.get_data_type_as_variant_type())
        display_name = node.get_display_name().Text
        client.disconnect()
        return json.dumps({"status": "success", "node_id": node_id,
                           "display_name": display_name,
                           "value": str(value), "data_type": data_type})
    except Exception as e:
        try:
            client.disconnect()
        except Exception:
            pass
        return json.dumps({"status": "error", "error": str(e)})


def opcua_write_node(node_id: str, value: str, data_type: str = "string") -> str:
    """Write a value to an OPC-UA node."""
    client, err = _get_opcua_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from opcua import ua
        client.connect()
        node = client.get_node(node_id)
        type_map = {
            "int": int, "integer": int, "float": float, "double": float,
            "bool": lambda x: x.lower() in ("true", "1", "yes"),
            "string": str,
        }
        converter = type_map.get(data_type.lower(), str)
        converted = converter(value)
        node.set_value(converted)
        client.disconnect()
        return json.dumps({"status": "success", "node_id": node_id,
                           "value_written": str(converted), "data_type": data_type})
    except Exception as e:
        try:
            client.disconnect()
        except Exception:
            pass
        return json.dumps({"status": "error", "error": str(e)})


def opcua_browse_nodes(node_id: str = "i=85", depth: int = 1) -> str:
    """Browse child nodes of an OPC-UA node. Default root is Objects folder (i=85)."""
    client, err = _get_opcua_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        client.connect()
        parent = client.get_node(node_id)
        children = parent.get_children()
        nodes = []
        for child in children[:100]:  # Limit to 100
            try:
                nodes.append({
                    "node_id": child.nodeid.to_string(),
                    "display_name": child.get_display_name().Text,
                    "node_class": str(child.get_node_class()),
                    "has_children": len(child.get_children()) > 0 if depth > 1 else None,
                })
            except Exception:
                nodes.append({"node_id": child.nodeid.to_string(), "display_name": "?", "node_class": "?"})
        client.disconnect()
        return json.dumps({"status": "success", "parent_node": node_id,
                           "children": nodes, "count": len(nodes)})
    except Exception as e:
        try:
            client.disconnect()
        except Exception:
            pass
        return json.dumps({"status": "error", "error": str(e)})


def opcua_server_info() -> str:
    """Get OPC-UA server information (endpoints, namespaces)."""
    client, err = _get_opcua_client()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        client.connect()
        endpoints = client.get_endpoints()
        namespaces = client.get_namespace_array()
        client.disconnect()
        eps = []
        for ep in endpoints[:10]:
            eps.append({
                "endpoint_url": ep.EndpointUrl,
                "security_mode": str(ep.SecurityMode),
                "security_policy": ep.SecurityPolicyUri,
            })
        return json.dumps({"status": "success",
                           "server_url": os.getenv("OPCUA_SERVER_URL", ""),
                           "endpoints": eps, "namespaces": namespaces})
    except Exception as e:
        try:
            client.disconnect()
        except Exception:
            pass
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

OPCUA_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "opcua_read_node",
        "description": "Read the current value of an OPC-UA node by node ID.",
        "parameters": {"type": "object", "properties": {
            "node_id": {"type": "string", "description": "OPC-UA node ID (e.g. 'ns=2;i=1', 'ns=2;s=Temperature')"},
        }, "required": ["node_id"]}}},
    {"type": "function", "function": {
        "name": "opcua_write_node",
        "description": "Write a value to an OPC-UA node.",
        "parameters": {"type": "object", "properties": {
            "node_id": {"type": "string", "description": "OPC-UA node ID"},
            "value": {"type": "string", "description": "Value to write (as string, will be converted)"},
            "data_type": {"type": "string", "description": "Data type: string, int, float, bool (default string)"},
        }, "required": ["node_id", "value"]}}},
    {"type": "function", "function": {
        "name": "opcua_browse_nodes",
        "description": "Browse child nodes of an OPC-UA node. Discover available data points.",
        "parameters": {"type": "object", "properties": {
            "node_id": {"type": "string", "description": "Parent node ID (default 'i=85' = Objects folder)"},
            "depth": {"type": "integer", "description": "Browse depth (default 1)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "opcua_server_info",
        "description": "Get OPC-UA server info: endpoints, namespaces, security modes.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
]

_DISPATCH = {
    "opcua_read_node": lambda a: opcua_read_node(a["node_id"]),
    "opcua_write_node": lambda a: opcua_write_node(a["node_id"], a["value"], a.get("data_type", "string")),
    "opcua_browse_nodes": lambda a: opcua_browse_nodes(a.get("node_id", "i=85"), a.get("depth", 1)),
    "opcua_server_info": lambda a: opcua_server_info(),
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
