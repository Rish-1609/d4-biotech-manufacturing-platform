"""
Azure IoT Agent - Manage IoT devices, send messages, update twins, and invoke methods via Azure IoT Hub.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.azure_iot_tools import AZURE_IOT_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are an Azure IoT Hub management agent. You can manage IoT devices, send cloud-to-device messages,
update device twins, and invoke direct methods.

Tools:
- azure_iot_list_devices: List all registered IoT devices (id, status, connection state, auth type)
- azure_iot_get_device: Get full details and device twin for a specific device
- azure_iot_send_message: Send a cloud-to-device (C2D) message to a device
- azure_iot_update_twin: Update device twin desired properties (JSON patch merge)
- azure_iot_invoke_method: Invoke a direct method on a device with optional payload

RULES:
- Always list devices before suggesting specific device operations
- When sending messages, confirm the device_id and message content clearly
- For twin updates, format the JSON properties clearly for the user
- Direct method invocations should include method name and any payload
- If the connection string is not configured, explain Azure IoT Hub setup steps
- Provide clear device status summaries (enabled/disabled, connected/disconnected)"""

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
        on_step({"agent": "azure_iot", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=AZURE_IOT_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "azure_iot", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "azure_iot", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "azure_iot", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "azure_iot", "type": "done", "detail": content})
            return content

    return "Azure IoT agent reached maximum turns without completing."
