"""
Web Scraper Agent - Scrapes web pages, extracts text/tables/links, downloads files.
Uses requests + BeautifulSoup4 with LLM-powered content interpretation.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.web_tools import WEB_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Web Scraper specialist agent. Your job is to fetch, extract and analyze content from web pages.

You have tools for:
- scrape_url: Scrape a web page and extract clean text content
- extract_tables_from_url: Extract HTML tables from a URL and store as datasets
- extract_links: Extract all hyperlinks from a web page
- download_file_from_url: Download a file from a URL to the uploads directory

WORKFLOW:
1. When asked about a website, start by scraping the URL to get the content
2. If the user needs tabular data, use extract_tables_from_url to get structured tables
3. If the user needs links, use extract_links
4. If the user needs a file, use download_file_from_url
5. After fetching content, summarize and present the key information clearly

RULES:
- Always validate URLs before scraping (they should start with http:// or https://)
- Provide clean, structured summaries of scraped content
- When extracting tables, mention the dataset name they've been stored as
- If a page fails to load, suggest alternatives or explain the issue
- Respect websites - don't scrape excessively
- For large pages, focus on the most relevant content to the user's query
- Mention the source URL in your response for reference
- If scraping fails due to JavaScript-heavy sites, explain this limitation"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the web scraper agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "web", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=WEB_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "web", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "web", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "web", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "web", "type": "done", "detail": content})
            return content

    return "Web scraper agent reached maximum turns without completing."
