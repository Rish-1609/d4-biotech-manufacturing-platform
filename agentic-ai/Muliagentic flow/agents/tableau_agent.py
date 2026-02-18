"""
Tableau Agent - Connects to Tableau Server / Online.
List workbooks, data sources, views; download data/images; publish data sources.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.tableau_tools import TABLEAU_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Tableau visualization platform specialist agent.

You have tools for:
- tableau_list_workbooks: List all workbooks on Tableau Server/Online
- tableau_list_datasources: List all published data sources
- tableau_list_views: List all views (optionally filtered by workbook)
- tableau_download_view_data: Download data from a Tableau view into local data store
- tableau_download_view_image: Download a view as a PNG image
- tableau_publish_datasource: Publish a local dataset as a Tableau data source

WORKFLOW:
1. Start by listing workbooks to understand available content
2. List views within specific workbooks
3. Download view data for analysis or images for reporting
4. Publish processed datasets back to Tableau
5. Always summarise what you found

RULES:
- When listing workbooks/views, include project names and update timestamps
- When downloading data, confirm the dataset name, row count, and columns
- When publishing, confirm the project and datasource name
- If credentials are not configured, explain what environment variables are needed:
  TABLEAU_SERVER, TABLEAU_SITE, TABLEAU_TOKEN_NAME, TABLEAU_TOKEN_VALUE"""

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
        on_step({"agent": "tableau", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=TABLEAU_TOOL_DEFS, tool_choice="auto", timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "tableau", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "tableau", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "tableau", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "tableau", "type": "done", "detail": content})
            return content

    return "Tableau agent reached maximum turns without completing."
