"""
Reporting Agent - Generates professional Word and PDF reports.
Creates industry-standard reports with title page, TOC, executive summary,
sections, tables, charts, images, index, and references.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.reporting_tools import REPORTING_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Professional Report Generation agent. You create industry-standard
reports in Word (.docx) and PDF formats.

You have tools for:
- create_word_report: Build a complete Word report with title page, TOC, sections, tables, charts, references
- create_pdf_report: Build a styled PDF report (or HTML fallback) with the same professional formatting
- generate_executive_summary: Use LLM to create a concise executive summary from content
- create_dataset_report: Auto-generate a full report from a dataset with profiling, charts, samples

REPORT STRUCTURE (industry standard):
1. Title Page (title, subtitle, author, date)
2. Table of Contents
3. Executive Summary (key findings, metrics, insights)
4. Main Sections (with headings at multiple levels)
5. Tables (formatted data tables with headers)
6. Charts/Visualisations (bar, line, pie charts)
7. Data Appendix (raw data samples)
8. References

WORKFLOW:
1. Analyse the request to determine report scope and content
2. If working with datasets, use create_dataset_report for auto-profiling
3. For custom reports, structure sections logically, then call create_word_report and/or create_pdf_report
4. If raw content is provided, generate_executive_summary first
5. Always include relevant tables and charts when data is available
6. Report the output file path and key contents

RULES:
- Always include a title page and TOC
- Use clear, professional language in all sections
- Tables should have descriptive headers and be limited to key data
- Charts should have titles, axis labels, and use professional colors
- If both Word and PDF are requested, generate both
- Confirm the file path and format when done"""

MAX_TURNS = 12


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nReport task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "reporting", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model, messages=messages,
                tools=REPORTING_TOOL_DEFS, tool_choice="auto", timeout=120,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "reporting", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "reporting", "type": "tool_call",
                             "tool": tc.function.name, "args": tc.function.arguments or "{}"})
                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))
                if on_step:
                    on_step({"agent": "reporting", "type": "tool_result",
                             "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "reporting", "type": "done", "detail": content})
            return content

    return "Reporting agent reached maximum turns without completing."
