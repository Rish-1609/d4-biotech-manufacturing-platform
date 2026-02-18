"""
Tool definitions for the Document/PDF Agent.
Reads PDFs, extracts text, tables, and metadata. Uses LLM for summarization.
Supports PDF, DOCX, and plain text files.
"""

import os
import json
import re
import data_store
import pandas as pd
from dotenv import load_dotenv

load_dotenv()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
SAMPLE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "sample_data")


def _resolve_path(file_path: str) -> str:
    """Resolve file path across known directories."""
    if os.path.isabs(file_path) and os.path.exists(file_path):
        return file_path
    for d in [UPLOAD_DIR, SAMPLE_DIR]:
        p = os.path.join(d, file_path)
        if os.path.exists(p):
            return p
    root = os.path.dirname(os.path.dirname(__file__))
    rp = os.path.join(root, file_path)
    if os.path.exists(rp):
        return rp
    return file_path


def read_pdf(file_path: str, max_pages: int = 0) -> str:
    """Extract text from a PDF file using PyMuPDF (fitz)."""
    try:
        import fitz  # PyMuPDF

        resolved = _resolve_path(file_path)
        if not os.path.exists(resolved):
            return json.dumps({"status": "error", "error": f"File not found: {file_path}"})

        doc = fitz.open(resolved)
        total_pages = len(doc)
        pages_to_read = total_pages if max_pages <= 0 else min(max_pages, total_pages)

        pages = []
        full_text = []
        for i in range(pages_to_read):
            page = doc[i]
            text = page.get_text("text")
            pages.append({"page": i + 1, "text": text[:2000], "char_count": len(text)})
            full_text.append(text)

        doc.close()

        combined = "\n\n".join(full_text)

        return json.dumps({
            "status": "success",
            "file": os.path.basename(file_path),
            "total_pages": total_pages,
            "pages_read": pages_to_read,
            "total_characters": len(combined),
            "text": combined[:8000],  # Limit to avoid token overflow
            "pages": pages[:5],  # First 5 page previews
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "PyMuPDF not installed. Run: pip install pymupdf"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_pdf_pdfminer(file_path: str) -> str:
    """Extract text from PDF using pdfminer.six (fallback method)."""
    try:
        from pdfminer.high_level import extract_text

        resolved = _resolve_path(file_path)
        if not os.path.exists(resolved):
            return json.dumps({"status": "error", "error": f"File not found: {file_path}"})

        text = extract_text(resolved)

        return json.dumps({
            "status": "success",
            "file": os.path.basename(file_path),
            "total_characters": len(text),
            "text": text[:8000],
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "pdfminer.six not installed. Run: pip install pdfminer.six"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def extract_pdf_tables(file_path: str, dataset_name: str = "") -> str:
    """Extract tables from a PDF and store as a dataset."""
    try:
        import fitz

        resolved = _resolve_path(file_path)
        if not os.path.exists(resolved):
            return json.dumps({"status": "error", "error": f"File not found: {file_path}"})

        doc = fitz.open(resolved)
        all_tables = []

        for page_num in range(len(doc)):
            page = doc[page_num]
            tables = page.find_tables()
            for table in tables:
                df = table.to_pandas()
                if not df.empty:
                    all_tables.append({"page": page_num + 1, "rows": len(df), "cols": len(df.columns)})
                    # Store the first good table
                    if len(df) >= 2:
                        name = dataset_name or f"{os.path.splitext(os.path.basename(file_path))[0]}_table_p{page_num+1}"
                        data_store.store_dataset(name, df, source=f"pdf:{file_path}")

        doc.close()

        if not all_tables:
            return json.dumps({"status": "success", "message": "No tables found in the PDF.", "tables_found": 0})

        stored_datasets = data_store.list_datasets()
        return json.dumps({
            "status": "success",
            "file": os.path.basename(file_path),
            "tables_found": len(all_tables),
            "table_details": all_tables,
            "datasets_stored": [d["name"] for d in stored_datasets if "pdf" in d.get("source", "")],
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "PyMuPDF not installed. Run: pip install pymupdf"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def read_text_file(file_path: str) -> str:
    """Read a plain text file (.txt, .md, .log, etc.)."""
    try:
        resolved = _resolve_path(file_path)
        if not os.path.exists(resolved):
            return json.dumps({"status": "error", "error": f"File not found: {file_path}"})

        with open(resolved, "r", encoding="utf-8", errors="replace") as f:
            text = f.read()

        return json.dumps({
            "status": "success",
            "file": os.path.basename(file_path),
            "total_characters": len(text),
            "line_count": text.count("\n") + 1,
            "text": text[:8000],
        }, default=str)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def list_documents() -> str:
    """List available document files (PDF, DOCX, TXT, MD) in sample_data/ and uploads/."""
    docs = []
    for directory, label in [(SAMPLE_DIR, "sample_data"), (UPLOAD_DIR, "uploads")]:
        if os.path.exists(directory):
            for f in os.listdir(directory):
                ext = os.path.splitext(f)[1].lower()
                if ext in (".pdf", ".docx", ".txt", ".md", ".log", ".rtf"):
                    fpath = os.path.join(directory, f)
                    docs.append({
                        "file": f,
                        "location": label,
                        "type": ext[1:],
                        "size_kb": round(os.path.getsize(fpath) / 1024, 1),
                    })
    return json.dumps({"documents": docs})


def get_pdf_metadata(file_path: str) -> str:
    """Get PDF metadata: author, title, page count, creation date, etc."""
    try:
        import fitz

        resolved = _resolve_path(file_path)
        if not os.path.exists(resolved):
            return json.dumps({"status": "error", "error": f"File not found: {file_path}"})

        doc = fitz.open(resolved)
        meta = doc.metadata
        page_count = len(doc)
        file_size_kb = round(os.path.getsize(resolved) / 1024, 1)
        doc.close()

        return json.dumps({
            "status": "success",
            "file": os.path.basename(file_path),
            "pages": page_count,
            "size_kb": file_size_kb,
            "title": meta.get("title", ""),
            "author": meta.get("author", ""),
            "subject": meta.get("subject", ""),
            "creator": meta.get("creator", ""),
            "creation_date": meta.get("creationDate", ""),
            "modification_date": meta.get("modDate", ""),
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "PyMuPDF not installed."})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ----- OpenAI Tool Definitions -----

DOCUMENT_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "read_pdf",
            "description": "Extract text from a PDF file. Returns page-by-page text content.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the PDF file"},
                    "max_pages": {"type": "integer", "description": "Max pages to read (0 = all, default 0)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_pdf_pdfminer",
            "description": "Extract text from PDF using pdfminer (alternative/fallback method).",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the PDF"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "extract_pdf_tables",
            "description": "Extract tables from a PDF and store them as datasets for analysis.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the PDF"},
                    "dataset_name": {"type": "string", "description": "Custom dataset name (optional)"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_text_file",
            "description": "Read a plain text file (.txt, .md, .log, etc.).",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the text file"},
                },
                "required": ["file_path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_documents",
            "description": "List available document files (PDF, DOCX, TXT, MD) in sample_data/ and uploads/.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_pdf_metadata",
            "description": "Get PDF metadata: author, title, page count, creation date.",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Path or filename of the PDF"},
                },
                "required": ["file_path"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "read_pdf": read_pdf,
    "read_pdf_pdfminer": read_pdf_pdfminer,
    "extract_pdf_tables": extract_pdf_tables,
    "read_text_file": read_text_file,
    "list_documents": list_documents,
    "get_pdf_metadata": get_pdf_metadata,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
