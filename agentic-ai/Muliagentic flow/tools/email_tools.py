"""
Tool definitions for the Email Agent.
Gmail integration via IMAP (read) and SMTP (send).
Requires Gmail App Password in .env: GMAIL_ADDRESS, GMAIL_APP_PASSWORD
"""

import os
import json
import glob
import imaplib
import smtplib
import email as email_lib
import mimetypes
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email.mime.image import MIMEImage
from email import encoders
from email.header import decode_header
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

GMAIL_ADDRESS = os.getenv("GMAIL_ADDRESS", "rushabh1609rs@gmail.com")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")
IMAP_SERVER = "imap.gmail.com"
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587


def _check_credentials() -> str | None:
    """Check if Gmail credentials are configured."""
    if not GMAIL_APP_PASSWORD:
        return json.dumps({
            "error": "Gmail App Password not configured. Add GMAIL_APP_PASSWORD to your .env file. "
                     "To generate one: Google Account > Security > 2-Step Verification > App Passwords."
        })
    return None


def _decode_header_value(val):
    """Safely decode email header."""
    if val is None:
        return ""
    decoded_parts = decode_header(str(val))
    result = []
    for part, charset in decoded_parts:
        if isinstance(part, bytes):
            result.append(part.decode(charset or "utf-8", errors="replace"))
        else:
            result.append(str(part))
    return " ".join(result)


def _parse_email_message(msg) -> dict:
    """Parse an email.message.Message into a structured dict."""
    subject = _decode_header_value(msg.get("Subject", ""))
    from_addr = _decode_header_value(msg.get("From", ""))
    to_addr = _decode_header_value(msg.get("To", ""))
    date_str = msg.get("Date", "")
    message_id = msg.get("Message-ID", "")

    # Extract body
    body = ""
    if msg.is_multipart():
        for part in msg.walk():
            content_type = part.get_content_type()
            if content_type == "text/plain":
                try:
                    body = part.get_payload(decode=True).decode("utf-8", errors="replace")
                except Exception:
                    body = str(part.get_payload())
                break
            elif content_type == "text/html" and not body:
                try:
                    body = part.get_payload(decode=True).decode("utf-8", errors="replace")
                except Exception:
                    body = str(part.get_payload())
    else:
        try:
            body = msg.get_payload(decode=True).decode("utf-8", errors="replace")
        except Exception:
            body = str(msg.get_payload())

    # Get attachments
    attachments = []
    if msg.is_multipart():
        for part in msg.walk():
            if part.get_content_disposition() == "attachment":
                fname = part.get_filename()
                if fname:
                    attachments.append(_decode_header_value(fname))

    return {
        "message_id": message_id,
        "subject": subject,
        "from": from_addr,
        "to": to_addr,
        "date": date_str,
        "body": body[:3000],  # Limit body size
        "attachments": attachments,
        "has_attachments": len(attachments) > 0,
    }


def _resolve_attachment_paths(attachments: list) -> list:
    """
    Resolve attachment paths.  Accepts:
      - absolute paths
      - relative paths (resolved from outputs/ directory)
      - plain filenames (looked up in outputs/)
      - glob patterns like "outputs/*.png"
    Returns list of absolute paths that exist on disk.
    """
    OUTPUTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")
    resolved = []
    for entry in attachments:
        entry = entry.strip()
        if not entry:
            continue

        # Try as absolute path
        if os.path.isabs(entry) and os.path.isfile(entry):
            resolved.append(entry)
            continue

        # Try relative to CWD
        if os.path.isfile(entry):
            resolved.append(os.path.abspath(entry))
            continue

        # Try inside outputs/
        candidate = os.path.join(OUTPUTS_DIR, os.path.basename(entry))
        if os.path.isfile(candidate):
            resolved.append(candidate)
            continue

        # Try glob (e.g. "outputs/*.png" or "*.png")
        matches = glob.glob(entry)
        if not matches:
            matches = glob.glob(os.path.join(OUTPUTS_DIR, entry))
        for m in matches:
            if os.path.isfile(m):
                resolved.append(os.path.abspath(m))

    return list(dict.fromkeys(resolved))  # deduplicate while preserving order


def _list_output_files() -> list:
    """Return list of files available in the outputs/ directory."""
    OUTPUTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")
    if not os.path.isdir(OUTPUTS_DIR):
        return []
    return [f for f in os.listdir(OUTPUTS_DIR) if os.path.isfile(os.path.join(OUTPUTS_DIR, f))]


def send_email(to: str, subject: str, body: str, cc: str = "", bcc: str = "",
               attachments: list = None, attach_latest_outputs: bool = False) -> str:
    """Send an email via Gmail SMTP with optional file attachments.
    
    Args:
        to: Recipient email address
        subject: Email subject line
        body: Email body text (plain text)
        cc: CC recipients (comma-separated, optional)
        bcc: BCC recipients (comma-separated, optional)
        attachments: List of file paths to attach (can be absolute, relative, or filenames from outputs/)
        attach_latest_outputs: If True, automatically attach all recent files from outputs/ directory
    """
    cred_err = _check_credentials()
    if cred_err:
        return cred_err

    try:
        msg = MIMEMultipart("mixed")
        msg["From"] = GMAIL_ADDRESS
        msg["To"] = to
        msg["Subject"] = subject
        if cc:
            msg["Cc"] = cc
        if bcc:
            msg["Bcc"] = bcc

        # Attach body as plain text
        msg.attach(MIMEText(body, "plain"))

        # Resolve attachment paths
        file_paths = []
        if attachments:
            file_paths = _resolve_attachment_paths(attachments)

        # Auto-attach outputs if requested
        if attach_latest_outputs:
            OUTPUTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")
            if os.path.isdir(OUTPUTS_DIR):
                output_files = sorted(
                    [os.path.join(OUTPUTS_DIR, f) for f in os.listdir(OUTPUTS_DIR)
                     if os.path.isfile(os.path.join(OUTPUTS_DIR, f))],
                    key=os.path.getmtime,
                    reverse=True,
                )[:10]  # Cap at 10 most recent files
                for fp in output_files:
                    if fp not in file_paths:
                        file_paths.append(fp)

        # Attach files
        attached_files = []
        for filepath in file_paths:
            try:
                filename = os.path.basename(filepath)
                content_type, _ = mimetypes.guess_type(filepath)
                if content_type is None:
                    content_type = "application/octet-stream"
                maintype, subtype = content_type.split("/", 1)

                with open(filepath, "rb") as f:
                    file_data = f.read()

                if maintype == "image":
                    part = MIMEImage(file_data, _subtype=subtype)
                else:
                    part = MIMEBase(maintype, subtype)
                    part.set_payload(file_data)
                    encoders.encode_base64(part)

                part.add_header("Content-Disposition", "attachment", filename=filename)
                msg.attach(part)
                attached_files.append(filename)
            except Exception as attach_err:
                attached_files.append(f"{os.path.basename(filepath)} (FAILED: {attach_err})")

        # Build recipient list
        recipients = [to]
        if cc:
            recipients.extend([a.strip() for a in cc.split(",")])
        if bcc:
            recipients.extend([a.strip() for a in bcc.split(",")])

        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.starttls()
            server.login(GMAIL_ADDRESS, GMAIL_APP_PASSWORD)
            server.sendmail(GMAIL_ADDRESS, recipients, msg.as_string())

        return json.dumps({
            "status": "sent",
            "to": to,
            "subject": subject,
            "cc": cc or None,
            "attachments": attached_files if attached_files else None,
            "attachment_count": len(attached_files),
            "timestamp": datetime.now().isoformat(),
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_inbox(count: int = 10, folder: str = "INBOX") -> str:
    """Read recent emails from Gmail inbox."""
    cred_err = _check_credentials()
    if cred_err:
        return cred_err

    try:
        imap = imaplib.IMAP4_SSL(IMAP_SERVER)
        imap.login(GMAIL_ADDRESS, GMAIL_APP_PASSWORD)
        imap.select(folder, readonly=True)

        _, message_numbers = imap.search(None, "ALL")
        nums = message_numbers[0].split()

        # Get last N emails
        recent = nums[-count:] if len(nums) >= count else nums
        recent.reverse()  # Newest first

        emails = []
        for num in recent:
            _, data = imap.fetch(num, "(RFC822)")
            raw = data[0][1]
            msg = email_lib.message_from_bytes(raw)
            parsed = _parse_email_message(msg)
            parsed["uid"] = num.decode()
            # Truncate body for list view
            parsed["body_preview"] = parsed["body"][:200]
            del parsed["body"]
            emails.append(parsed)

        imap.close()
        imap.logout()

        return json.dumps({
            "status": "success",
            "folder": folder,
            "total_in_folder": len(nums),
            "returned": len(emails),
            "emails": emails,
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def search_emails(query: str, folder: str = "INBOX", count: int = 10) -> str:
    """Search emails by subject, sender, or keyword using IMAP SEARCH."""
    cred_err = _check_credentials()
    if cred_err:
        return cred_err

    try:
        imap = imaplib.IMAP4_SSL(IMAP_SERVER)
        imap.login(GMAIL_ADDRESS, GMAIL_APP_PASSWORD)
        imap.select(folder, readonly=True)

        # Build IMAP search criteria
        # Try OR search: subject, from, body
        search_criteria = f'(OR OR SUBJECT "{query}" FROM "{query}" BODY "{query}")'

        _, message_numbers = imap.search(None, search_criteria)
        nums = message_numbers[0].split()

        recent = nums[-count:] if len(nums) >= count else nums
        recent.reverse()

        emails = []
        for num in recent:
            _, data = imap.fetch(num, "(RFC822)")
            raw = data[0][1]
            msg = email_lib.message_from_bytes(raw)
            parsed = _parse_email_message(msg)
            parsed["uid"] = num.decode()
            parsed["body_preview"] = parsed["body"][:200]
            del parsed["body"]
            emails.append(parsed)

        imap.close()
        imap.logout()

        return json.dumps({
            "status": "success",
            "query": query,
            "results_found": len(emails),
            "emails": emails,
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_email_detail(uid: str, folder: str = "INBOX") -> str:
    """Read the full content of a specific email by its UID."""
    cred_err = _check_credentials()
    if cred_err:
        return cred_err

    try:
        imap = imaplib.IMAP4_SSL(IMAP_SERVER)
        imap.login(GMAIL_ADDRESS, GMAIL_APP_PASSWORD)
        imap.select(folder, readonly=True)

        _, data = imap.fetch(uid.encode(), "(RFC822)")
        raw = data[0][1]
        msg = email_lib.message_from_bytes(raw)
        parsed = _parse_email_message(msg)

        imap.close()
        imap.logout()

        return json.dumps({"status": "success", "email": parsed}, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def get_inbox_summary(folder: str = "INBOX") -> str:
    """Get a summary of the inbox: total, unread, recent senders, top subjects."""
    cred_err = _check_credentials()
    if cred_err:
        return cred_err

    try:
        imap = imaplib.IMAP4_SSL(IMAP_SERVER)
        imap.login(GMAIL_ADDRESS, GMAIL_APP_PASSWORD)
        imap.select(folder, readonly=True)

        # Total emails
        _, all_nums = imap.search(None, "ALL")
        total = len(all_nums[0].split()) if all_nums[0] else 0

        # Unread emails
        _, unread_nums = imap.search(None, "UNSEEN")
        unread = len(unread_nums[0].split()) if unread_nums[0] else 0

        # Get last 20 for summary
        nums = all_nums[0].split()
        recent = nums[-20:] if len(nums) >= 20 else nums
        recent.reverse()

        senders = {}
        subjects = []
        for num in recent:
            _, data = imap.fetch(num, "(RFC822)")
            raw = data[0][1]
            msg = email_lib.message_from_bytes(raw)
            sender = _decode_header_value(msg.get("From", ""))
            subject = _decode_header_value(msg.get("Subject", ""))
            senders[sender] = senders.get(sender, 0) + 1
            subjects.append({"subject": subject, "from": sender, "date": msg.get("Date", "")})

        imap.close()
        imap.logout()

        top_senders = sorted(senders.items(), key=lambda x: x[1], reverse=True)[:5]

        return json.dumps({
            "status": "success",
            "folder": folder,
            "total_emails": total,
            "unread_emails": unread,
            "top_senders": [{"sender": s, "count": c} for s, c in top_senders],
            "recent_subjects": subjects[:10],
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ----- OpenAI Tool Definitions -----

EMAIL_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "send_email",
            "description": "Send an email via Gmail SMTP with optional file attachments. Can attach charts (PNG), reports (DOCX/PDF), and any files from the outputs/ directory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "to": {"type": "string", "description": "Recipient email address"},
                    "subject": {"type": "string", "description": "Email subject line"},
                    "body": {"type": "string", "description": "Email body text (plain text)"},
                    "cc": {"type": "string", "description": "CC recipients (comma-separated, optional)"},
                    "bcc": {"type": "string", "description": "BCC recipients (comma-separated, optional)"},
                    "attachments": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of file paths to attach. Can be filenames from outputs/ directory (e.g., 'chart_sales.png', 'report.docx') or full paths. Use list_output_files to see available files."
                    },
                    "attach_latest_outputs": {
                        "type": "boolean",
                        "description": "If true, automatically attach all recent files from the outputs/ directory (charts, reports, etc.). Useful when user says 'send everything' or 'attach the analysis'."
                    },
                },
                "required": ["to", "subject", "body"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_output_files",
            "description": "List all files available in the outputs/ directory. These are generated charts (PNG), reports (DOCX, PDF), and other analysis outputs that can be attached to emails.",
            "parameters": {
                "type": "object",
                "properties": {},
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_inbox",
            "description": "Read recent emails from Gmail inbox. Returns subject, sender, date, and preview.",
            "parameters": {
                "type": "object",
                "properties": {
                    "count": {"type": "integer", "description": "Number of recent emails to fetch (default 10, max 50)"},
                    "folder": {"type": "string", "description": "IMAP folder to read (default: INBOX)"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_emails",
            "description": "Search emails by subject, sender, or keyword within Gmail.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Search query (searches subject, sender, body)"},
                    "folder": {"type": "string", "description": "IMAP folder to search (default: INBOX)"},
                    "count": {"type": "integer", "description": "Max results to return (default 10)"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_email_detail",
            "description": "Read the full content of a specific email by its UID number.",
            "parameters": {
                "type": "object",
                "properties": {
                    "uid": {"type": "string", "description": "Email UID number from read_inbox or search results"},
                    "folder": {"type": "string", "description": "IMAP folder (default: INBOX)"},
                },
                "required": ["uid"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_inbox_summary",
            "description": "Get inbox summary: total count, unread count, top senders, recent subjects.",
            "parameters": {
                "type": "object",
                "properties": {
                    "folder": {"type": "string", "description": "IMAP folder (default: INBOX)"},
                },
            },
        },
    },
]

def list_output_files() -> str:
    """List all files in the outputs/ directory that can be attached to emails."""
    files = _list_output_files()
    OUTPUTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "outputs")
    file_info = []
    for f in files:
        fp = os.path.join(OUTPUTS_DIR, f)
        size_kb = os.path.getsize(fp) / 1024
        ext = os.path.splitext(f)[1].lower()
        ftype = {
            ".png": "Chart/Image", ".jpg": "Image", ".jpeg": "Image",
            ".docx": "Word Report", ".pdf": "PDF Report",
            ".csv": "CSV Data", ".xlsx": "Excel File",
        }.get(ext, "File")
        file_info.append({"filename": f, "type": ftype, "size_kb": round(size_kb, 1)})
    return json.dumps({
        "status": "success",
        "output_directory": OUTPUTS_DIR,
        "files": file_info,
        "total": len(file_info),
    })


_TOOL_FN_MAP = {
    "send_email": send_email,
    "list_output_files": list_output_files,
    "read_inbox": read_inbox,
    "search_emails": search_emails,
    "read_email_detail": read_email_detail,
    "get_inbox_summary": get_inbox_summary,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
