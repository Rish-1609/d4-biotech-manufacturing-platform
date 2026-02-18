"""
Tool definitions for the Web Scraper Agent.
Scrapes web pages, extracts text/tables/links, downloads content.
Includes Tavily AI-powered web search when TAVILY_API_KEY is configured.
"""

import os
import json
import re
import data_store
import pandas as pd
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")


def scrape_url(url: str, extract_type: str = "text") -> str:
    """Scrape a web page and extract text content, or full HTML."""
    try:
        import requests
        from bs4 import BeautifulSoup

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        resp = requests.get(url, headers=headers, timeout=15)
        resp.raise_for_status()

        soup = BeautifulSoup(resp.text, "html.parser")

        # Remove script and style elements
        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()

        if extract_type == "html":
            content = resp.text[:10000]
        else:
            content = soup.get_text(separator="\n", strip=True)
            # Clean up multiple blank lines
            content = re.sub(r"\n{3,}", "\n\n", content)

        title = soup.title.string.strip() if soup.title and soup.title.string else ""

        # Get meta description
        meta_desc = ""
        meta = soup.find("meta", attrs={"name": "description"})
        if meta:
            meta_desc = meta.get("content", "")

        return json.dumps({
            "status": "success",
            "url": url,
            "title": title,
            "meta_description": meta_desc,
            "content_length": len(content),
            "content": content[:8000],
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "beautifulsoup4 or requests not installed."})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def extract_tables_from_url(url: str, dataset_prefix: str = "web") -> str:
    """Extract HTML tables from a web page and store them as datasets."""
    try:
        import requests

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        resp = requests.get(url, headers=headers, timeout=15)
        resp.raise_for_status()

        tables = pd.read_html(resp.text)

        if not tables:
            return json.dumps({"status": "success", "message": "No tables found on the page.", "tables_found": 0})

        stored = []
        for i, df in enumerate(tables):
            if len(df) >= 1:  # At least 1 data row
                name = f"{dataset_prefix}_table_{i+1}"
                data_store.store_dataset(name, df, source=f"web:{url}")
                stored.append({
                    "dataset_name": name,
                    "rows": len(df),
                    "columns": list(df.columns),
                })

        return json.dumps({
            "status": "success",
            "url": url,
            "tables_found": len(tables),
            "tables_stored": stored,
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "Install: pip install lxml html5lib"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def extract_links(url: str, filter_pattern: str = "") -> str:
    """Extract all links (URLs) from a web page. Optionally filter by pattern."""
    try:
        import requests
        from bs4 import BeautifulSoup
        from urllib.parse import urljoin

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        resp = requests.get(url, headers=headers, timeout=15)
        resp.raise_for_status()

        soup = BeautifulSoup(resp.text, "html.parser")

        links = []
        for a in soup.find_all("a", href=True):
            href = urljoin(url, a["href"])
            text = a.get_text(strip=True)[:100]
            if filter_pattern and not re.search(filter_pattern, href, re.IGNORECASE):
                continue
            links.append({"url": href, "text": text})

        # Deduplicate
        seen = set()
        unique = []
        for link in links:
            if link["url"] not in seen:
                seen.add(link["url"])
                unique.append(link)

        return json.dumps({
            "status": "success",
            "source_url": url,
            "total_links": len(unique),
            "filter_applied": filter_pattern or None,
            "links": unique[:100],  # Limit to 100
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "beautifulsoup4 not installed."})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def download_file_from_url(url: str, filename: str = "") -> str:
    """Download a file from a URL and save to uploads/ directory."""
    try:
        import requests

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        resp = requests.get(url, headers=headers, timeout=30, stream=True)
        resp.raise_for_status()

        if not filename:
            # Try to get filename from URL or headers
            if "Content-Disposition" in resp.headers:
                cd = resp.headers["Content-Disposition"]
                fname_match = re.search(r'filename="?([^"]+)"?', cd)
                if fname_match:
                    filename = fname_match.group(1)
            if not filename:
                filename = url.split("/")[-1].split("?")[0] or "download"

        os.makedirs(UPLOAD_DIR, exist_ok=True)
        dest = os.path.join(UPLOAD_DIR, filename)
        with open(dest, "wb") as f:
            for chunk in resp.iter_content(8192):
                f.write(chunk)

        size_kb = round(os.path.getsize(dest) / 1024, 1)

        return json.dumps({
            "status": "downloaded",
            "url": url,
            "filename": filename,
            "saved_to": f"uploads/{filename}",
            "size_kb": size_kb,
        })
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


def tavily_search(query: str, max_results: int = 5, include_answer: bool = True) -> str:
    """AI-powered web search using Tavily API. Returns relevant search results with summaries."""
    try:
        api_key = os.getenv("TAVILY_API_KEY", "")
        if not api_key:
            return json.dumps({
                "status": "error",
                "error": "TAVILY_API_KEY not configured. Set it in .env or via the AI Tracker credentials page."
            })

        import requests
        resp = requests.post(
            "https://api.tavily.com/search",
            json={
                "api_key": api_key,
                "query": query,
                "max_results": min(max_results, 10),
                "include_answer": include_answer,
                "search_depth": "advanced",
            },
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()

        results = []
        for r in data.get("results", []):
            results.append({
                "title": r.get("title", ""),
                "url": r.get("url", ""),
                "content": r.get("content", "")[:500],
                "score": r.get("score", 0),
            })

        return json.dumps({
            "status": "success",
            "query": query,
            "answer": data.get("answer", ""),
            "results": results,
            "total_results": len(results),
        }, default=str)
    except ImportError:
        return json.dumps({"status": "error", "error": "Install: pip install requests"})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})


# ----- OpenAI Tool Definitions -----

WEB_TOOL_DEFS = [
    {
        "type": "function",
        "function": {
            "name": "scrape_url",
            "description": "Scrape a web page and extract text content. Use extract_type='html' for raw HTML.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The URL to scrape"},
                    "extract_type": {"type": "string", "description": "What to extract: 'text' (default) or 'html'",
                                     "enum": ["text", "html"]},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "extract_tables_from_url",
            "description": "Extract HTML tables from a web page and store as datasets for analysis.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The URL containing tables"},
                    "dataset_prefix": {"type": "string", "description": "Prefix for stored dataset names (default: 'web')"},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "extract_links",
            "description": "Extract all links (URLs) from a web page. Optionally filter by regex pattern.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The URL to extract links from"},
                    "filter_pattern": {"type": "string", "description": "Regex pattern to filter links (optional)"},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "download_file_from_url",
            "description": "Download a file from a URL and save to uploads/ for later ingestion.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "URL of the file to download"},
                    "filename": {"type": "string", "description": "Custom filename to save as (optional)"},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "tavily_search",
            "description": "AI-powered web search using Tavily. Returns relevant results with summaries and an AI-generated answer. Better than scraping for research queries.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "The search query"},
                    "max_results": {"type": "integer", "description": "Maximum number of results (1-10, default 5)"},
                    "include_answer": {"type": "boolean", "description": "Include AI-generated answer summary (default true)"},
                },
                "required": ["query"],
            },
        },
    },
]

_TOOL_FN_MAP = {
    "scrape_url": scrape_url,
    "extract_tables_from_url": extract_tables_from_url,
    "extract_links": extract_links,
    "download_file_from_url": download_file_from_url,
    "tavily_search": tavily_search,
}


def handle_tool_call(tool_call) -> str:
    fn = _TOOL_FN_MAP.get(tool_call.function.name)
    if not fn:
        return json.dumps({"error": f"Unknown tool: {tool_call.function.name}"})
    args = json.loads(tool_call.function.arguments) if tool_call.function.arguments else {}
    return fn(**args)


def create_tool_response(tool_call, result: str) -> dict:
    return {"role": "tool", "tool_call_id": tool_call.id, "content": result}
