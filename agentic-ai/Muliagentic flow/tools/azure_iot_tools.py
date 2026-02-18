"""
Tool definitions for the Azure IoT Hub Agent.
Connects to Azure IoT Hub for device management, telemetry, and cloud-to-device messaging.
Requires: AZURE_IOT_HUB_CONNECTION_STRING in .env
"""

import os
import json
from dotenv import load_dotenv

load_dotenv()


def _get_iot_registry():
    """Get IoT Hub registry manager. Returns (registry, error_str)."""
    try:
        from azure.iot.hub import IoTHubRegistryManager
    except ImportError:
        return None, "azure-iot-hub not installed. Run: pip install azure-iot-hub"

    conn_str = os.getenv("AZURE_IOT_HUB_CONNECTION_STRING", "")
    if not conn_str:
        return None, "AZURE_IOT_HUB_CONNECTION_STRING not configured in .env"

    try:
        registry = IoTHubRegistryManager(conn_str)
        return registry, None
    except Exception as e:
        return None, f"Failed to connect: {str(e)}"


# ─── Tool functions ──────────────────────────────────────────────────

def azure_iot_list_devices(max_devices: int = 50) -> str:
    """List devices registered in Azure IoT Hub."""
    registry, err = _get_iot_registry()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        devices = registry.get_devices(max_devices)
        items = []
        for d in devices:
            items.append({
                "device_id": d.device_id,
                "status": d.status,
                "connection_state": d.connection_state,
                "last_activity": str(d.last_activity_time) if d.last_activity_time else None,
                "authentication_type": d.authentication.type if d.authentication else "unknown",
            })
        return json.dumps({"status": "success", "devices": items, "count": len(items)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def azure_iot_get_device(device_id: str) -> str:
    """Get device details and twin from IoT Hub."""
    registry, err = _get_iot_registry()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        device = registry.get_device(device_id)
        twin = registry.get_twin(device_id)
        return json.dumps({"status": "success", "device": {
            "device_id": device.device_id,
            "status": device.status,
            "connection_state": device.connection_state,
            "last_activity": str(device.last_activity_time) if device.last_activity_time else None,
            "twin_desired": twin.properties.desired if twin.properties else {},
            "twin_reported": twin.properties.reported if twin.properties else {},
            "tags": twin.tags or {},
        }})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def azure_iot_send_message(device_id: str, message: str) -> str:
    """Send a cloud-to-device (C2D) message to a device."""
    registry, err = _get_iot_registry()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from azure.iot.hub.models import CloudToDeviceMethod
        registry.send_c2d_message(device_id, message)
        return json.dumps({"status": "success", "device_id": device_id,
                           "message": "C2D message sent successfully"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def azure_iot_update_twin(device_id: str, desired_json: str = "{}",
                          tags_json: str = "{}") -> str:
    """Update device twin desired properties or tags."""
    registry, err = _get_iot_registry()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        desired = json.loads(desired_json)
        tags = json.loads(tags_json)
        twin = registry.get_twin(device_id)
        patch = {"properties": {"desired": desired}}
        if tags:
            patch["tags"] = tags
        updated = registry.update_twin(device_id, patch, twin.etag)
        return json.dumps({"status": "success", "device_id": device_id,
                           "message": "Twin updated successfully"})
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid JSON: {e}"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def azure_iot_invoke_method(device_id: str, method_name: str,
                            payload_json: str = "{}") -> str:
    """Invoke a direct method on a device."""
    registry, err = _get_iot_registry()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        from azure.iot.hub.models import CloudToDeviceMethod
        payload = json.loads(payload_json)
        method = CloudToDeviceMethod(method_name=method_name, payload=payload)
        result = registry.invoke_device_method(device_id, method)
        return json.dumps({"status": "success", "device_id": device_id,
                           "method": method_name,
                           "response_status": result.status,
                           "response_payload": result.payload})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

AZURE_IOT_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "azure_iot_list_devices",
        "description": "List devices registered in Azure IoT Hub with status and connection state.",
        "parameters": {"type": "object", "properties": {
            "max_devices": {"type": "integer", "description": "Max devices to return (default 50)"},
        }, "required": []}}},
    {"type": "function", "function": {
        "name": "azure_iot_get_device",
        "description": "Get device details including twin (desired/reported properties, tags).",
        "parameters": {"type": "object", "properties": {
            "device_id": {"type": "string", "description": "Device ID in IoT Hub"},
        }, "required": ["device_id"]}}},
    {"type": "function", "function": {
        "name": "azure_iot_send_message",
        "description": "Send a cloud-to-device (C2D) message to a specific IoT device.",
        "parameters": {"type": "object", "properties": {
            "device_id": {"type": "string", "description": "Target device ID"},
            "message": {"type": "string", "description": "Message content to send"},
        }, "required": ["device_id", "message"]}}},
    {"type": "function", "function": {
        "name": "azure_iot_update_twin",
        "description": "Update device twin desired properties or tags.",
        "parameters": {"type": "object", "properties": {
            "device_id": {"type": "string", "description": "Device ID"},
            "desired_json": {"type": "string", "description": "JSON of desired properties to set"},
            "tags_json": {"type": "string", "description": "JSON of tags to set"},
        }, "required": ["device_id"]}}},
    {"type": "function", "function": {
        "name": "azure_iot_invoke_method",
        "description": "Invoke a direct method (command) on an IoT device and get the response.",
        "parameters": {"type": "object", "properties": {
            "device_id": {"type": "string", "description": "Device ID"},
            "method_name": {"type": "string", "description": "Name of the direct method to invoke"},
            "payload_json": {"type": "string", "description": "JSON payload to send with the method"},
        }, "required": ["device_id", "method_name"]}}},
]

_DISPATCH = {
    "azure_iot_list_devices": lambda a: azure_iot_list_devices(a.get("max_devices", 50)),
    "azure_iot_get_device": lambda a: azure_iot_get_device(a["device_id"]),
    "azure_iot_send_message": lambda a: azure_iot_send_message(a["device_id"], a["message"]),
    "azure_iot_update_twin": lambda a: azure_iot_update_twin(a["device_id"], a.get("desired_json", "{}"), a.get("tags_json", "{}")),
    "azure_iot_invoke_method": lambda a: azure_iot_invoke_method(a["device_id"], a["method_name"], a.get("payload_json", "{}")),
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
