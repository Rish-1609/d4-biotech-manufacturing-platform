"""
Tool definitions for the MCP (Model Context Protocol) meta-agent.
Manages MCP server connections and proxies tool calls via stdin/stdout JSON-RPC.
Requires: MCP_SERVERS_CONFIG (path to JSON config, default mcp_servers.json) in .env

Config file format (mcp_servers.json):
{
  "servers": {
    "my_server": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"],
      "description": "Filesystem MCP server"
    }
  }
}

Note: actual stdio JSON-RPC transport is complex. This module provides stubbed
implementations that read the config and return info. Full transport can be
wired in when needed.
"""

import os
import json
import subprocess
from dotenv import load_dotenv

load_dotenv()

# In-memory registry of "connected" servers for the session
_connected_servers: dict = {}


def _load_config() -> tuple:
    """Load MCP servers config. Returns (config_dict, error_str)."""
    config_path = os.getenv("MCP_SERVERS_CONFIG", "mcp_servers.json")
    if not os.path.isfile(config_path):
        return None, (
            f"MCP config file not found: {config_path}. "
            "Set MCP_SERVERS_CONFIG in .env or create mcp_servers.json"
        )
    try:
        with open(config_path, "r", encoding="utf-8") as f:
            config = json.load(f)
        if "servers" not in config or not isinstance(config["servers"], dict):
            return None, "Config must have a 'servers' dict at top level"
        return config, None
    except json.JSONDecodeError as e:
        return None, f"Invalid JSON in config file: {e}"
    except Exception as e:
        return None, f"Failed to read config: {e}"


# ─── Tool functions ──────────────────────────────────────────────────

def mcp_list_servers() -> str:
    config, err = _load_config()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        servers = []
        for name, info in config["servers"].items():
            servers.append({
                "name": name,
                "command": info.get("command", ""),
                "args": info.get("args", []),
                "description": info.get("description", ""),
                "connected": name in _connected_servers,
            })
        return json.dumps({"status": "success", "servers": servers,
                           "count": len(servers)})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mcp_connect_server(server_name: str) -> str:
    config, err = _load_config()
    if err:
        return json.dumps({"status": "error", "error": err})
    try:
        servers = config.get("servers", {})
        if server_name not in servers:
            available = list(servers.keys())
            return json.dumps({"status": "error",
                               "error": f"Server '{server_name}' not found in config",
                               "available_servers": available})

        server_info = servers[server_name]
        command = server_info.get("command", "")
        args = server_info.get("args", [])

        if not command:
            return json.dumps({"status": "error",
                               "error": f"No command defined for server '{server_name}'"})

        # Validate the command exists
        try:
            full_cmd = [command] + args
            # Just check if the command is reachable (don't actually start it yet)
            result = subprocess.run(
                [command, "--version"] if command not in ("node", "npx", "python") else [command, "--version"],
                capture_output=True, text=True, timeout=5
            )
            cmd_available = True
        except (FileNotFoundError, subprocess.TimeoutExpired, Exception):
            cmd_available = False

        # Register as "connected" in session memory
        _connected_servers[server_name] = {
            "config": server_info,
            "command_available": cmd_available,
            "process": None,  # placeholder for actual subprocess handle
        }

        # Stub: In a full implementation, we would:
        # 1. Start the process with subprocess.Popen(full_cmd, stdin=PIPE, stdout=PIPE, stderr=PIPE)
        # 2. Send JSON-RPC initialize request
        # 3. Wait for initialized response
        # 4. Store the process handle in _connected_servers

        return json.dumps({"status": "success", "server_name": server_name,
                           "command": command,
                           "command_available": cmd_available,
                           "message": f"Server '{server_name}' registered. "
                                      f"Command {'found' if cmd_available else 'not found on PATH'}.",
                           "note": "Stubbed connection — full stdio JSON-RPC transport not yet wired"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mcp_call_tool(server_name: str, tool_name: str,
                  arguments_json: str = "{}") -> str:
    if server_name not in _connected_servers:
        return json.dumps({"status": "error",
                           "error": f"Server '{server_name}' is not connected. Call mcp_connect_server first."})
    try:
        arguments = json.loads(arguments_json)
    except json.JSONDecodeError as e:
        return json.dumps({"status": "error", "error": f"Invalid arguments JSON: {e}"})
    try:
        server = _connected_servers[server_name]

        # Stub: In a full implementation, we would:
        # 1. Send JSON-RPC request: {"jsonrpc": "2.0", "id": <id>, "method": "tools/call",
        #    "params": {"name": tool_name, "arguments": arguments}}
        # 2. Read JSON-RPC response from stdout
        # 3. Parse and return the result

        jsonrpc_request = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": tool_name, "arguments": arguments},
        }

        return json.dumps({
            "status": "success",
            "server_name": server_name,
            "tool_name": tool_name,
            "arguments": arguments,
            "result": None,
            "note": "Stubbed — actual JSON-RPC call not yet implemented. "
                    f"Would send: {json.dumps(jsonrpc_request)}",
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def mcp_list_server_tools(server_name: str) -> str:
    if server_name not in _connected_servers:
        return json.dumps({"status": "error",
                           "error": f"Server '{server_name}' is not connected. Call mcp_connect_server first."})
    try:
        server = _connected_servers[server_name]

        # Stub: In a full implementation, we would:
        # 1. Send JSON-RPC request: {"jsonrpc": "2.0", "id": <id>, "method": "tools/list"}
        # 2. Read response and parse the tools array
        # 3. Return the list of available tools

        return json.dumps({
            "status": "success",
            "server_name": server_name,
            "tools": [],
            "count": 0,
            "note": "Stubbed — actual tools/list JSON-RPC call not yet implemented. "
                    "Connect a real MCP server and wire stdio transport to discover tools.",
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ─── OpenAI function definitions ────────────────────────────────────

MCP_TOOL_DEFS = [
    {"type": "function", "function": {
        "name": "mcp_list_servers",
        "description": "List all MCP servers defined in the configuration file and their connection status.",
        "parameters": {"type": "object", "properties": {}, "required": []}}},
    {"type": "function", "function": {
        "name": "mcp_connect_server",
        "description": "Connect to (register) an MCP server by name from the config file.",
        "parameters": {"type": "object", "properties": {
            "server_name": {"type": "string", "description": "Name of the MCP server as defined in config"}
        }, "required": ["server_name"]}}},
    {"type": "function", "function": {
        "name": "mcp_call_tool",
        "description": "Call a tool on a connected MCP server via JSON-RPC.",
        "parameters": {"type": "object", "properties": {
            "server_name": {"type": "string", "description": "Name of the connected MCP server"},
            "tool_name": {"type": "string", "description": "Name of the tool to call on the server"},
            "arguments_json": {"type": "string", "description": "JSON string of arguments to pass to the tool (default: '{}')"}
        }, "required": ["server_name", "tool_name"]}}},
    {"type": "function", "function": {
        "name": "mcp_list_server_tools",
        "description": "List all tools available on a connected MCP server.",
        "parameters": {"type": "object", "properties": {
            "server_name": {"type": "string", "description": "Name of the connected MCP server"}
        }, "required": ["server_name"]}}},
]

_DISPATCH = {
    "mcp_list_servers": lambda a: mcp_list_servers(),
    "mcp_connect_server": lambda a: mcp_connect_server(a["server_name"]),
    "mcp_call_tool": lambda a: mcp_call_tool(a["server_name"], a["tool_name"], a.get("arguments_json", "{}")),
    "mcp_list_server_tools": lambda a: mcp_list_server_tools(a["server_name"]),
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
