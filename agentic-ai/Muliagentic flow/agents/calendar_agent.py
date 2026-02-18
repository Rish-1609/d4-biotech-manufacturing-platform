"""
Calendar Agent - Manages calendar events: create, list, search, update, delete, find free slots.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.calendar_tools import CALENDAR_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Calendar specialist agent that manages scheduling and events.

You have tools for:
- create_event: Create a new event with title, time, location, and attendees
- list_events: List upcoming events within a time window (default 7 days)
- search_events: Search events by title, description, location, or attendees
- update_event: Update an existing event (title, time, location, etc.)
- delete_event: Cancel/delete an event by its ID
- find_free_slots: Find available time slots on a specific date

WORKFLOW:
1. For scheduling: check existing events first with list_events, then create_event
2. For finding free time: use find_free_slots with the desired date
3. When creating events, always use ISO datetime format: YYYY-MM-DDTHH:MM:SS
4. After creating/updating/deleting, confirm the action with details
5. For event lookups, use search_events with relevant keywords

IMPORTANT - CALENDAR INTEGRATION:
When you create an event, the system automatically generates:
- An .ics file that can be imported into ANY calendar app (Google, Outlook, Apple, etc.)
- A direct Google Calendar link to add the event
- A direct Outlook Calendar link to add the event

ALWAYS include these links in your response so the user can actually block their calendar.
The response from create_event will contain "ics_file", "google_calendar_link", "outlook_calendar_link", and "instructions" fields.
Present the "instructions" field to the user so they can import the event into their real calendar.

RULES:
- Always use ISO format for dates/times (YYYY-MM-DDTHH:MM:SS)
- Today's date should be inferred from the current context
- When scheduling meetings, check for conflicts first
- Provide clear confirmations after any calendar modification
- Include event ID in responses for future reference
- ALWAYS show the calendar import links (.ics, Google Calendar, Outlook) after creating an event"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the calendar agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "calendar", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=CALENDAR_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "calendar", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "calendar", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "calendar", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "calendar", "type": "done", "detail": content})
            return content

    return "Calendar agent reached maximum turns without completing."
