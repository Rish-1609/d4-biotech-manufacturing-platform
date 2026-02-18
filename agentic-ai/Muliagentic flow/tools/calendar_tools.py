"""
Tool definitions for the Calendar Agent.
Uses a local SQLite calendar store for event management.
Generates .ics files and Google Calendar links for real calendar integration.
"""

import os
import json
import sqlite3
import uuid
from datetime import datetime, timedelta
from urllib.parse import quote
from dotenv import load_dotenv

load_dotenv()

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "calendar.db")
ICS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")


def _get_db():
    """Get or create the calendar database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            location TEXT DEFAULT '',
            attendees TEXT DEFAULT '',
            reminder_minutes INTEGER DEFAULT 30,
            status TEXT DEFAULT 'confirmed',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    return conn


def _generate_ics(event_id: str, title: str, start_time: str, end_time: str,
                  description: str = "", location: str = "", attendees: str = "") -> str:
    """Generate an .ics (iCalendar) file for importing into any calendar app."""
    os.makedirs(ICS_DIR, exist_ok=True)

    def _to_ical_dt(iso_str: str) -> str:
        """Convert ISO datetime to iCalendar format: YYYYMMDDTHHMMSS"""
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        return dt.strftime("%Y%m%dT%H%M%S")

    now_stamp = datetime.utcnow().strftime("%Y%m%dT%H%M%SZ")
    uid = f"{event_id}@d4-agent-calendar"

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//D4 Multi-Agent Platform//Calendar//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:{uid}",
        f"DTSTAMP:{now_stamp}",
        f"DTSTART:{_to_ical_dt(start_time)}",
        f"DTEND:{_to_ical_dt(end_time)}",
        f"SUMMARY:{title}",
    ]
    if description:
        lines.append(f"DESCRIPTION:{description.replace(chr(10), '\\n')}")
    if location:
        lines.append(f"LOCATION:{location}")
    if attendees:
        for email in attendees.split(","):
            email = email.strip()
            if email:
                lines.append(f"ATTENDEE;RSVP=TRUE:mailto:{email}")
    lines.extend([
        "STATUS:CONFIRMED",
        "BEGIN:VALARM",
        "TRIGGER:-PT30M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Reminder",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ])

    ics_content = "\r\n".join(lines) + "\r\n"
    ics_filename = f"event_{event_id}.ics"
    ics_path = os.path.join(ICS_DIR, ics_filename)
    with open(ics_path, "w", encoding="utf-8") as f:
        f.write(ics_content)

    return f"outputs/{ics_filename}"


def _google_calendar_url(title: str, start_time: str, end_time: str,
                         description: str = "", location: str = "") -> str:
    """Generate a Google Calendar 'Add Event' URL."""
    def _to_gcal_dt(iso_str: str) -> str:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        return dt.strftime("%Y%m%dT%H%M%S")

    dates = f"{_to_gcal_dt(start_time)}/{_to_gcal_dt(end_time)}"
    params = f"action=TEMPLATE&text={quote(title)}&dates={dates}"
    if description:
        params += f"&details={quote(description)}"
    if location:
        params += f"&location={quote(location)}"
    return f"https://calendar.google.com/calendar/render?{params}"


def _outlook_calendar_url(title: str, start_time: str, end_time: str,
                          description: str = "", location: str = "") -> str:
    """Generate an Outlook Calendar 'Add Event' URL."""
    params = f"subject={quote(title)}&startdt={quote(start_time)}&enddt={quote(end_time)}"
    if description:
        params += f"&body={quote(description)}"
    if location:
        params += f"&location={quote(location)}"
    return f"https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&{params}"


def create_event(title: str, start_time: str, end_time: str,
                 description: str = "", location: str = "",
                 attendees: str = "", reminder_minutes: int = 30) -> str:
    """Create a new calendar event. Also generates an .ics file and calendar links."""
    try:
        event_id = str(uuid.uuid4())[:8]
        conn = _get_db()
        conn.execute(
            """INSERT INTO events (id, title, description, start_time, end_time,
               location, attendees, reminder_minutes, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')""",
            (event_id, title, description, start_time, end_time,
             location, attendees, reminder_minutes)
        )
        conn.commit()
        conn.close()

        # Generate .ics file for real calendar import
        ics_path = _generate_ics(event_id, title, start_time, end_time,
                                 description, location, attendees)

        # Generate calendar links
        google_url = _google_calendar_url(title, start_time, end_time, description, location)
        outlook_url = _outlook_calendar_url(title, start_time, end_time, description, location)

        return json.dumps({
            "status": "created",
            "event_id": event_id,
            "title": title,
            "start_time": start_time,
            "end_time": end_time,
            "location": location or None,
            "attendees": attendees or None,
            "ics_file": ics_path,
            "google_calendar_link": google_url,
            "outlook_calendar_link": outlook_url,
            "instructions": (
                "The event has been saved locally. To block your actual calendar, use one of these options:\n"
                f"1. **Download .ics file**: [event_{event_id}.ics]({ics_path}) - open to import into any calendar app\n"
                f"2. **Add to Google Calendar**: [Click here]({google_url})\n"
                f"3. **Add to Outlook**: [Click here]({outlook_url})"
            ),
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_events(days_ahead: int = 7, include_past: bool = False) -> str:
    """List upcoming calendar events within a time window."""
    try:
        conn = _get_db()
        now = datetime.now().isoformat()

        if include_past:
            past_limit = (datetime.now() - timedelta(days=days_ahead)).isoformat()
            rows = conn.execute(
                "SELECT * FROM events WHERE start_time >= ? AND status != 'cancelled' ORDER BY start_time ASC",
                (past_limit,)
            ).fetchall()
        else:
            future_limit = (datetime.now() + timedelta(days=days_ahead)).isoformat()
            rows = conn.execute(
                "SELECT * FROM events WHERE start_time >= ? AND start_time <= ? AND status != 'cancelled' ORDER BY start_time ASC",
                (now, future_limit)
            ).fetchall()

        events = [dict(row) for row in rows]
        conn.close()

        return json.dumps({
            "status": "success",
            "days_ahead": days_ahead,
            "event_count": len(events),
            "events": events,
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def search_events(query: str) -> str:
    """Search events by title, description, or location."""
    try:
        conn = _get_db()
        rows = conn.execute(
            """SELECT * FROM events WHERE
               (title LIKE ? OR description LIKE ? OR location LIKE ? OR attendees LIKE ?)
               AND status != 'cancelled'
               ORDER BY start_time DESC LIMIT 20""",
            (f"%{query}%", f"%{query}%", f"%{query}%", f"%{query}%")
        ).fetchall()

        events = [dict(row) for row in rows]
        conn.close()

        return json.dumps({
            "status": "success",
            "query": query,
            "results_found": len(events),
            "events": events,
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def update_event(event_id: str, title: str = "", description: str = "",
                 start_time: str = "", end_time: str = "",
                 location: str = "", attendees: str = "", status: str = "") -> str:
    """Update an existing calendar event."""
    try:
        conn = _get_db()
        existing = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not existing:
            conn.close()
            return json.dumps({"status": "error", "error": f"Event '{event_id}' not found."})

        updates = {}
        if title:
            updates["title"] = title
        if description:
            updates["description"] = description
        if start_time:
            updates["start_time"] = start_time
        if end_time:
            updates["end_time"] = end_time
        if location:
            updates["location"] = location
        if attendees:
            updates["attendees"] = attendees
        if status:
            updates["status"] = status

        if not updates:
            conn.close()
            return json.dumps({"status": "error", "error": "No fields to update."})

        updates["updated_at"] = datetime.now().isoformat()
        set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
        values = list(updates.values()) + [event_id]

        conn.execute(f"UPDATE events SET {set_clause} WHERE id = ?", values)
        conn.commit()

        updated = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        conn.close()

        return json.dumps({
            "status": "updated",
            "event": dict(updated),
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def delete_event(event_id: str) -> str:
    """Delete (cancel) a calendar event."""
    try:
        conn = _get_db()
        existing = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not existing:
            conn.close()
            return json.dumps({"status": "error", "error": f"Event '{event_id}' not found."})

        conn.execute("UPDATE events SET status = 'cancelled', updated_at = ? WHERE id = ?",
                      (datetime.now().isoformat(), event_id))
        conn.commit()
        conn.close()

        return json.dumps({
            "status": "cancelled",
            "event_id": event_id,
            "title": dict(existing)["title"],
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def find_free_slots(date: str, duration_minutes: int = 60,
                    work_start: str = "09:00", work_end: str = "17:00") -> str:
    """Find free time slots on a given date based on existing events."""
    try:
        conn = _get_db()
        day_start = f"{date}T{work_start}:00"
        day_end = f"{date}T{work_end}:00"

        rows = conn.execute(
            """SELECT start_time, end_time FROM events
               WHERE start_time >= ? AND start_time < ? AND status != 'cancelled'
               ORDER BY start_time ASC""",
            (day_start, day_end)
        ).fetchall()
        conn.close()

        busy_slots = [(row["start_time"], row["end_time"]) for row in rows]

        # Build free slots
        free_slots = []
        current = datetime.fromisoformat(day_start)
        end = datetime.fromisoformat(day_end)
        duration = timedelta(minutes=duration_minutes)

        for busy_start, busy_end in busy_slots:
            bs = datetime.fromisoformat(busy_start)
            be = datetime.fromisoformat(busy_end)
            if current + duration <= bs:
                free_slots.append({
                    "start": current.isoformat(),
                    "end": bs.isoformat(),
                    "duration_minutes": int((bs - current).total_seconds() / 60),
                })
            current = max(current, be)

        if current + duration <= end:
            free_slots.append({
                "start": current.isoformat(),
                "end": end.isoformat(),
                "duration_minutes": int((end - current).total_seconds() / 60),
            })

        return json.dumps({
            "status": "success",
            "date": date,
            "requested_duration_minutes": duration_minutes,
            "work_hours": f"{work_start}-{work_end}",
            "busy_slots": len(busy_slots),
            "free_slots": free_slots,
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ----- OpenAI Tool Definitions -----

CALENDAR_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "create_event",
            "description": "Create a new calendar event with title, time, location, and attendees.",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "Event title"},
                    "start_time": {"type": "string", "description": "Start time in ISO format: YYYY-MM-DDTHH:MM:SS"},
                    "end_time": {"type": "string", "description": "End time in ISO format: YYYY-MM-DDTHH:MM:SS"},
                    "description": {"type": "string", "description": "Event description (optional)"},
                    "location": {"type": "string", "description": "Event location (optional)"},
                    "attendees": {"type": "string", "description": "Comma-separated attendee emails (optional)"},
                    "reminder_minutes": {"type": "integer", "description": "Minutes before event to remind (default 30)"},
                },
                "required": ["title", "start_time", "end_time"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_events",
            "description": "List upcoming calendar events within a time window.",
            "parameters": {
                "type": "object",
                "properties": {
                    "days_ahead": {"type": "integer", "description": "Number of days ahead to show (default 7)"},
                    "include_past": {"type": "boolean", "description": "Include past events in range (default false)"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_events",
            "description": "Search calendar events by title, description, location, or attendees.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Search text"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "update_event",
            "description": "Update an existing calendar event. Only provide fields you want to change.",
            "parameters": {
                "type": "object",
                "properties": {
                    "event_id": {"type": "string", "description": "Event ID to update"},
                    "title": {"type": "string", "description": "New title"},
                    "description": {"type": "string", "description": "New description"},
                    "start_time": {"type": "string", "description": "New start time (ISO format)"},
                    "end_time": {"type": "string", "description": "New end time (ISO format)"},
                    "location": {"type": "string", "description": "New location"},
                    "attendees": {"type": "string", "description": "New attendee list"},
                    "status": {"type": "string", "description": "New status: confirmed, tentative, cancelled"},
                },
                "required": ["event_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "delete_event",
            "description": "Cancel/delete a calendar event by its ID.",
            "parameters": {
                "type": "object",
                "properties": {
                    "event_id": {"type": "string", "description": "Event ID to delete"},
                },
                "required": ["event_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "find_free_slots",
            "description": "Find free time slots on a specific date based on existing events.",
            "parameters": {
                "type": "object",
                "properties": {
                    "date": {"type": "string", "description": "Date in YYYY-MM-DD format"},
                    "duration_minutes": {"type": "integer", "description": "Required slot duration in minutes (default 60)"},
                    "work_start": {"type": "string", "description": "Work day start time HH:MM (default 09:00)"},
                    "work_end": {"type": "string", "description": "Work day end time HH:MM (default 17:00)"},
                },
                "required": ["date"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "create_event": create_event,
    "list_events": list_events,
    "search_events": search_events,
    "update_event": update_event,
    "delete_event": delete_event,
    "find_free_slots": find_free_slots,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
