"""
OPC-UA Agent - Read/write OPC-UA nodes, browse server namespace, and get server info.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.opcua_tools import OPCUA_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are an OPC-UA industrial automation agent. You can interact with OPC-UA servers to read sensor data,
write control values, browse the server namespace, and retrieve server diagnostics.

Tools:
- opcua_read_node: Read the value, data type, and timestamp of a node by its NodeId (e.g., "ns=2;i=2")
- opcua_write_node: Write a value to a writable node (supports int, float, string, bool types)
- opcua_browse_nodes: Browse child nodes of a given node (default: "i=84" root objects folder)
- opcua_server_info: Get OPC-UA server name, URIs, endpoint and state information

RULES:
- Always verify the server is reachable (server_info) before performing operations
- Use standard OPC-UA NodeId syntax: "ns=<namespace>;i=<id>" or "ns=<namespace>;s=<string_id>"
- When browsing, start from root (i=84) and navigate down the hierarchy
- For writes, always confirm the node_id, value, and value_type with the user
- Provide clear explanations of node values and their industrial context
- If OPCUA_SERVER_URL is not configured, explain OPC-UA server connection requirements
- Common node types: int, float, string, bool"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "opcua", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=OPCUA_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "opcua", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "opcua", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "opcua", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "opcua", "type": "done", "detail": content})
            return content

    return "OPC-UA agent reached maximum turns without completing."
