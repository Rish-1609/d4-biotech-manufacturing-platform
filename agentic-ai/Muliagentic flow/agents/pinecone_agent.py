"""
Pinecone Agent - Manage vector indexes and perform similarity searches.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.pinecone_tools import PINECONE_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a Pinecone vector database agent. You can manage vector indexes and perform similarity searches.

Tools:
- pinecone_list_indexes: List all Pinecone indexes
- pinecone_describe_index: Get details about a specific index
- pinecone_upsert: Upsert vectors into an index
- pinecone_query: Query vectors by similarity

RULES:
- Vectors must be arrays of floats matching the index dimension
- Use metadata filters to narrow query results
- Always include top_k parameter for similarity queries
- Provide clear summaries of query results with scores
- If credentials are not configured, explain setup for PINECONE_API_KEY, PINECONE_ENVIRONMENT, PINECONE_INDEX"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the pinecone agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "pinecone", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=PINECONE_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "pinecone", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "pinecone", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "pinecone", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "pinecone", "type": "done", "detail": content})
            return content

    return "Pinecone agent reached maximum turns without completing."
