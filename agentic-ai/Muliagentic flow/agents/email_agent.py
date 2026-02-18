"""
Email Agent - Manages Gmail: send emails, read inbox, search, summarize.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.email_tools import EMAIL_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are an Email specialist agent connected to Gmail (rushabh1609rs@gmail.com).

You have tools for:
- send_email: Send an email to any recipient WITH file attachments (charts, reports, etc.)
- list_output_files: List all available files in outputs/ directory (charts, reports) that can be attached
- read_inbox: Read recent emails from inbox
- search_emails: Search emails by subject, sender, or keyword
- read_email_detail: Read full content of a specific email by UID
- get_inbox_summary: Get inbox summary with counts, top senders, recent subjects

CRITICAL ATTACHMENT WORKFLOW:
1. ALWAYS call list_output_files FIRST to see what charts/reports/files are available
2. When the user asks to send analysis, reports, visualizations, or charts by email:
   - Include the analysis/summary in the email BODY
   - ATTACH all relevant files from outputs/ (charts as .png, reports as .docx/.pdf)
   - Use the "attachments" parameter with a list of filenames
   - If many files are relevant, you can set "attach_latest_outputs": true
3. When context mentions charts or visualizations were created, ALWAYS attach them
4. When context mentions reports were generated, ALWAYS attach them

RULES:
- When sending emails, ALWAYS check for available attachments first using list_output_files
- When context from previous steps mentions generated files, attach them to the email
- Always confirm what was sent (recipient, subject, number of attachments)
- When reading emails, provide a clear summary with key details
- For inbox analysis, highlight important/unread emails and top senders
- Be concise but thorough in email summaries
- If credentials are not configured, explain how to set up Gmail App Password"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the email agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "email", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=EMAIL_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "email", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "email", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "email", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "email", "type": "done", "detail": content})
            return content

    return "Email agent reached maximum turns without completing."
