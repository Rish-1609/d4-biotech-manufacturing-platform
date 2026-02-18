"""
MCP Agent - Model Context Protocol server management.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.mcp_tools import MCP_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Model Context Protocol (MCP) integration agent. You can manage MCP server connections and invoke tools on connected servers.

Tools:
- mcp_list_servers: List all configured MCP servers and their connection status
- mcp_connect_server: Connect to a configured MCP server
- mcp_call_tool: Call a tool on a connected MCP server
- mcp_list_server_tools: List available tools on an MCP server

Available MCP Servers (in mcp_servers.json):
- filesystem: Read/write/search files in uploads, outputs, sample_data directories
- github: Manage repos, issues, PRs, commits, branches, code search (needs GITHUB_TOKEN)
- google-maps: Geocoding, directions, places search, distance matrix (needs GOOGLE_MAPS_API_KEY)
- brave-search: Web search, local search, news via Brave Search API (needs BRAVE_API_KEY)
- puppeteer: Browser automation, screenshots, PDF generation, web scraping
- slack: Channel messages, reactions, users, threads via Slack API (needs SLACK_BOT_TOKEN)
- memory: Persistent knowledge graph for entities, relations, observations
- sequential-thinking: Structured step-by-step reasoning with branching and revision
- fetch: HTTP requests, download web pages, convert to markdown for LLM consumption

RULES:
- Always list servers first to see what's available
- Connect to a server before calling its tools
- List server tools to understand available capabilities
- Pass arguments to tools as proper JSON objects
- Provide clear results from tool calls
- If config is missing, explain setup for MCP_SERVERS_CONFIG environment variable
- For servers needing API keys, ensure the corresponding env var is set"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the MCP agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "mcp", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=MCP_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "mcp", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "mcp", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "mcp", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "mcp", "type": "done", "detail": content})
            return content

    return "MCP agent reached maximum turns without completing."
