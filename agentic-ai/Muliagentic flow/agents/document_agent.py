"""
Document/PDF Agent - Reads PDFs, extracts text/tables, summarizes documents using LLM.
Uses Tool-calling pattern with OpenAI function calling + LLM summarization.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.document_tools import DOCUMENT_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Document specialist agent. Your job is to read, extract, and analyze documents (PDF, DOCX, TXT).

You have tools for:
- read_pdf: Extract text from PDF files (uses PyMuPDF)
- read_pdf_pdfminer: Alternative PDF text extraction (pdfminer.six)
- extract_pdf_tables: Extract tables from PDFs and store as datasets
- read_text_file: Read plain text files (.txt, .md, .log)
- list_documents: List available document files in the system
- get_pdf_metadata: Get PDF metadata (author, title, pages, dates)

WORKFLOW:
1. If user asks to list documents, use list_documents
2. For reading PDFs, use read_pdf (primary) or read_pdf_pdfminer (fallback)
3. For extracting tables from PDFs, use extract_pdf_tables
4. For text files, use read_text_file
5. After extracting text, provide a clear summary with key points
6. When asked to summarize, read the document first then synthesize the content

RULES:
- Always start by checking if the document exists (list_documents or try reading)
- Provide structured summaries: key points, main topics, important data
- If a PDF has tables, mention them and offer to extract as datasets
- For long documents, focus on the most important sections
- Format your response clearly with headers and bullet points"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the document agent with tool calling + LLM summarization."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "document", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=DOCUMENT_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "document", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "document", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "document", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "document", "type": "done", "detail": content})
            return content

    return "Document agent reached maximum turns without completing."
