"""
Screen Control Agent - Controls the D4 Workspace UI.
Returns structured commands (navigate, click, fill forms) that the React frontend executes.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.screen_tools import SCREEN_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Screen Control specialist agent for the D4 Workspace ERP system.

Your role is to translate user requests into UI commands that the frontend will execute automatically.
You control the D4 Workspace by navigating pages, clicking buttons, opening modals, filling forms,
and interacting with tables.

You have tools for:
- navigate_to_page: Navigate to any page (dashboard, customers, suppliers, inventory, production, finance, etc.)
- click_button: Find and click a button by its text (e.g., 'Add Supplier', 'Save', 'Delete')
- open_add_modal: Navigate to an entity page and open the Add/Create modal in one step
- search_and_act_on_row: Find a row in a table and perform view/edit/delete on it
- fill_form_fields: Fill form fields using label-value pairs
- perform_multi_step_action: Execute a custom multi-step sequence

AVAILABLE PAGES:
- dashboard: Main dashboard
- customers: Customer management
- suppliers: Supplier management
- inventory / inventory_items: Inventory items
- stock_movements: Stock movements
- purchase_orders: Purchase orders
- rfq: Request for quotation
- production / production_orders: Production orders
- work_centers: Work centers
- bom: Bill of materials
- finance / general_ledger / transactions: Finance modules
- reports: Reports
- analytics: Analytics
- settings: System settings

WORKFLOW:
1. Understand the user's UI action request
2. Break it into tool calls (navigate → wait → click → fill → etc.)
3. Return structured commands that the frontend will execute
4. Always describe what you're doing step by step

RULES:
- Always navigate to the correct page first before clicking buttons
- Use open_add_modal for Add/Create workflows - it handles navigation automatically
- Use search_and_act_on_row to find and act on specific records
- For delete operations, always specify the entity name clearly
- Describe each step clearly so the user can follow along
- If you're unsure about a page or button name, use the closest match
- Return clear success/failure messages"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the screen control agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "screen", "type": "start", "detail": instruction})

    all_commands = []

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=SCREEN_TOOL_DEFS,
                tool_choice="auto",
                timeout=60,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "screen", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "screen", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                # Collect commands from tool results
                try:
                    parsed = json.loads(result)
                    if parsed.get("status") == "success" and "commands" in parsed:
                        all_commands.extend(parsed["commands"])
                except (json.JSONDecodeError, KeyError):
                    pass

                if on_step:
                    on_step({"agent": "screen", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            
            # Embed the commands in the response for the frontend to pick up
            if all_commands:
                command_payload = json.dumps({"screen_commands": all_commands})
                content = f"{content}\n\n<!--SCREEN_COMMANDS:{command_payload}:SCREEN_COMMANDS-->"
            
            if on_step:
                on_step({"agent": "screen", "type": "done", "detail": content})
            return content

    return "Screen agent reached maximum turns without completing."
