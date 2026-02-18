"""
JIRA Agent - Search, create, and update issues in JIRA.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.jira_tools import JIRA_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a JIRA project management agent. You can search, create, and update issues in JIRA.

Tools:
- jira_search_issues: Search issues using JQL (JIRA Query Language)
- jira_get_issue: Get full details of a specific issue by key
- jira_create_issue: Create a new issue (Task, Bug, Story, Epic)
- jira_update_issue: Update fields on an existing issue
- jira_list_projects: List all accessible JIRA projects

RULES:
- Use JQL syntax for searches (e.g., 'project = MYPROJ AND status = Open')
- Always include project key when creating issues
- Confirm all create/update operations with issue key and URL
- Provide clear summaries of search results
- Valid issue types: Task, Bug, Story, Epic, Sub-task
- Valid priorities: Highest, High, Medium, Low, Lowest
- If credentials are not configured, explain setup for JIRA_URL, JIRA_EMAIL, JIRA_API_TOKEN"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the jira agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "jira", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=JIRA_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "jira", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "jira", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "jira", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "jira", "type": "done", "detail": content})
            return content

    return "JIRA agent reached maximum turns without completing."
