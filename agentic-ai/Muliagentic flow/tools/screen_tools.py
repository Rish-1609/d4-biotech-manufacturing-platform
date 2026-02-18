"""
Tool definitions for the Screen Control Agent.
Returns structured JSON commands that the React frontend can execute
to navigate pages, click buttons, fill forms, and interact with the D4 Workspace UI.
"""

import json

# Supported routes in the D4 Workspace
AVAILABLE_ROUTES = {
    "dashboard": "/dashboard",
    "customers": "/dashboard/customers",
    "suppliers": "/dashboard/inventory/suppliers",
    "inventory": "/dashboard/inventory",
    "inventory_items": "/dashboard/inventory/items",
    "stock_movements": "/dashboard/inventory/stock-movements",
    "purchase_orders": "/dashboard/inventory/purchase-orders",
    "rfq": "/dashboard/inventory/rfq",
    "production": "/dashboard/production",
    "production_orders": "/dashboard/production/orders",
    "work_centers": "/dashboard/production/work-centers",
    "bom": "/dashboard/production/bom",
    "finance": "/dashboard/finance",
    "general_ledger": "/dashboard/finance/general-ledger",
    "transactions": "/dashboard/finance/transactions",
    "reports": "/dashboard/reports",
    "analytics": "/dashboard/analytics",
    "settings": "/dashboard/settings",
}

# Supported actions
AVAILABLE_ACTIONS = [
    "navigate",           # Navigate to a page
    "click_button",       # Find and click a button by text/label
    "open_modal",         # Open a modal (Add/Create/Edit)
    "fill_form",          # Fill form fields
    "search_table",       # Search for a row in a table
    "click_table_action", # Click an action button on a table row (view/edit/delete)
    "scroll_to",          # Scroll to an element
    "wait",               # Wait for an element to appear
]


def navigate_to_page(page: str) -> str:
    """Navigate to a specific page in the D4 Workspace.
    
    Args:
        page: Page identifier (e.g., 'customers', 'suppliers', 'dashboard', 'inventory', 
              'production', 'finance', 'rfq', 'analytics', 'settings')
    """
    page_lower = page.lower().strip().replace(" ", "_")
    
    # Try exact match first
    route = AVAILABLE_ROUTES.get(page_lower)
    
    # Fuzzy match
    if not route:
        for key, val in AVAILABLE_ROUTES.items():
            if page_lower in key or key in page_lower:
                route = val
                break
    
    if not route:
        return json.dumps({
            "status": "error",
            "error": f"Unknown page: '{page}'. Available pages: {', '.join(AVAILABLE_ROUTES.keys())}"
        })
    
    return json.dumps({
        "status": "success",
        "commands": [
            {"action": "navigate", "route": route, "description": f"Navigating to {page}"}
        ]
    })


def click_button(button_text: str, wait_ms: int = 1000) -> str:
    """Find and click a button on the current page by its text content.
    
    Args:
        button_text: Text on the button to click (e.g., 'Add Supplier', 'Create New', 'Delete')
        wait_ms: Milliseconds to wait after clicking (default 1000)
    """
    return json.dumps({
        "status": "success",
        "commands": [
            {"action": "click_button", "button_text": button_text, "wait_ms": wait_ms,
             "description": f"Clicking button '{button_text}'"}
        ]
    })


def open_add_modal(entity: str) -> str:
    """Navigate to an entity page and open the Add/Create modal.
    
    Args:
        entity: The entity type (e.g., 'supplier', 'customer', 'inventory_item', 'purchase_order', 'rfq')
    """
    entity_lower = entity.lower().strip()
    
    # Map entity to route and button text
    entity_config = {
        "supplier": {"route": "/dashboard/inventory/suppliers", "button": "Add Supplier"},
        "customer": {"route": "/dashboard/customers", "button": "Add Customer"},
        "inventory_item": {"route": "/dashboard/inventory/items", "button": "Add Item"},
        "item": {"route": "/dashboard/inventory/items", "button": "Add Item"},
        "purchase_order": {"route": "/dashboard/inventory/purchase-orders", "button": "Create"},
        "rfq": {"route": "/dashboard/inventory/rfq", "button": "Create RFQ"},
        "production_order": {"route": "/dashboard/production/orders", "button": "Create"},
        "work_center": {"route": "/dashboard/production/work-centers", "button": "Add"},
        "bom": {"route": "/dashboard/production/bom", "button": "Create"},
    }
    
    config = entity_config.get(entity_lower)
    if not config:
        # Fuzzy match
        for key, val in entity_config.items():
            if entity_lower in key or key in entity_lower:
                config = val
                break
    
    if not config:
        return json.dumps({
            "status": "error",
            "error": f"Unknown entity: '{entity}'. Supported: {', '.join(entity_config.keys())}"
        })
    
    return json.dumps({
        "status": "success",
        "commands": [
            {"action": "navigate", "route": config["route"], "description": f"Navigating to {entity} page"},
            {"action": "wait", "wait_ms": 2000, "description": "Waiting for page to load"},
            {"action": "click_button", "button_text": config["button"], "wait_ms": 1500,
             "description": f"Opening {config['button']} modal"},
        ]
    })


def search_and_act_on_row(entity: str, search_name: str, row_action: str = "view") -> str:
    """Navigate to an entity page, find a row by name, and perform an action on it.
    
    Args:
        entity: The entity type ('supplier', 'customer', etc.)
        search_name: Name to search for in the table
        row_action: Action to perform on the row ('view', 'edit', 'delete')
    """
    entity_lower = entity.lower().strip()
    
    route_map = {
        "supplier": "/dashboard/inventory/suppliers",
        "customer": "/dashboard/customers",
        "inventory_item": "/dashboard/inventory/items",
        "item": "/dashboard/inventory/items",
        "purchase_order": "/dashboard/inventory/purchase-orders",
    }
    
    route = route_map.get(entity_lower)
    if not route:
        for key, val in route_map.items():
            if entity_lower in key or key in entity_lower:
                route = val
                break
    
    if not route:
        return json.dumps({
            "status": "error",
            "error": f"Unknown entity: '{entity}'. Supported: {', '.join(route_map.keys())}"
        })
    
    return json.dumps({
        "status": "success",
        "commands": [
            {"action": "navigate", "route": route, "description": f"Navigating to {entity} page"},
            {"action": "wait", "wait_ms": 2500, "description": "Waiting for table to load"},
            {"action": "search_table", "search_text": search_name,
             "description": f"Searching for '{search_name}' in table"},
            {"action": "click_table_action", "search_text": search_name, "row_action": row_action,
             "wait_ms": 1500, "description": f"Performing '{row_action}' on '{search_name}'"},
        ]
    })


def fill_form_fields(fields: dict) -> str:
    """Fill form fields in the currently open modal or form.
    
    Args:
        fields: Dictionary of field label -> value pairs 
                (e.g., {"Name": "Acme Corp", "Email": "info@acme.com", "Phone": "555-0100"})
    """
    if not fields:
        return json.dumps({"status": "error", "error": "No fields provided to fill."})
    
    commands = []
    for label, value in fields.items():
        commands.append({
            "action": "fill_form",
            "field_label": label,
            "field_value": str(value),
            "description": f"Filling '{label}' with '{value}'"
        })
    
    return json.dumps({
        "status": "success",
        "commands": commands
    })


def perform_multi_step_action(steps: list) -> str:
    """Perform a multi-step UI action sequence.
    
    Args:
        steps: List of step descriptions. Each step is a dict with:
               - action: 'navigate', 'click_button', 'wait', 'fill_form', 'search_table', 'click_table_action'
               - Plus action-specific parameters
    """
    if not steps:
        return json.dumps({"status": "error", "error": "No steps provided."})
    
    commands = []
    for step in steps:
        if isinstance(step, str):
            commands.append({"action": "info", "description": step})
        elif isinstance(step, dict):
            commands.append(step)
    
    return json.dumps({
        "status": "success",
        "commands": commands
    })


# ─── Tool Definitions for OpenAI Function Calling ─────────────────

SCREEN_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "navigate_to_page",
            "description": "Navigate to a specific page in the D4 Workspace. Supported pages: dashboard, customers, suppliers, inventory, inventory_items, stock_movements, purchase_orders, rfq, production, production_orders, work_centers, bom, finance, general_ledger, transactions, reports, analytics, settings.",
            "parameters": {
                "type": "object",
                "properties": {
                    "page": {
                        "type": "string",
                        "description": "Page to navigate to (e.g., 'customers', 'suppliers', 'inventory', 'dashboard', 'production', 'finance')"
                    },
                },
                "required": ["page"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "click_button",
            "description": "Find and click a button on the current page by its visible text. Use after navigating to the correct page.",
            "parameters": {
                "type": "object",
                "properties": {
                    "button_text": {
                        "type": "string",
                        "description": "The visible text on the button to click (e.g., 'Add Supplier', 'Create New', 'Delete', 'Save')"
                    },
                    "wait_ms": {
                        "type": "integer",
                        "description": "Milliseconds to wait after click (default 1000)"
                    },
                },
                "required": ["button_text"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "open_add_modal",
            "description": "Navigate to an entity page and open the Add/Create modal. Combines navigation + button click in one step. Supported entities: supplier, customer, inventory_item, item, purchase_order, rfq, production_order, work_center, bom.",
            "parameters": {
                "type": "object",
                "properties": {
                    "entity": {
                        "type": "string",
                        "description": "Entity type (e.g., 'supplier', 'customer', 'rfq', 'purchase_order')"
                    },
                },
                "required": ["entity"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_and_act_on_row",
            "description": "Navigate to an entity page, search for a specific row by name in the table, and perform an action (view/edit/delete) on it.",
            "parameters": {
                "type": "object",
                "properties": {
                    "entity": {
                        "type": "string",
                        "description": "Entity type (e.g., 'supplier', 'customer', 'inventory_item')"
                    },
                    "search_name": {
                        "type": "string",
                        "description": "Name of the item to find in the table"
                    },
                    "row_action": {
                        "type": "string",
                        "enum": ["view", "edit", "delete"],
                        "description": "Action to perform on the found row (default: 'view')"
                    },
                },
                "required": ["entity", "search_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "fill_form_fields",
            "description": "Fill form fields in the currently open modal or form. Provide field label and value pairs.",
            "parameters": {
                "type": "object",
                "properties": {
                    "fields": {
                        "type": "object",
                        "description": "Dictionary of field label -> value pairs (e.g., {\"Name\": \"Acme Corp\", \"Email\": \"info@acme.com\"})"
                    },
                },
                "required": ["fields"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "perform_multi_step_action",
            "description": "Execute a custom multi-step UI action sequence. Each step specifies an action and parameters.",
            "parameters": {
                "type": "object",
                "properties": {
                    "steps": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "action": {"type": "string", "description": "Action type: navigate, click_button, wait, fill_form, search_table, click_table_action"},
                                "route": {"type": "string"},
                                "button_text": {"type": "string"},
                                "wait_ms": {"type": "integer"},
                                "field_label": {"type": "string"},
                                "field_value": {"type": "string"},
                                "search_text": {"type": "string"},
                                "row_action": {"type": "string"},
                                "description": {"type": "string"},
                            },
                            "required": ["action"],
                        },
                        "description": "Array of step objects to execute sequentially"
                    },
                },
                "required": ["steps"],
            },
        },
    },
]


_TOOL_FN_MAP = {
    "navigate_to_page": navigate_to_page,
    "click_button": click_button,
    "open_add_modal": open_add_modal,
    "search_and_act_on_row": search_and_act_on_row,
    "fill_form_fields": fill_form_fields,
    "perform_multi_step_action": perform_multi_step_action,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
