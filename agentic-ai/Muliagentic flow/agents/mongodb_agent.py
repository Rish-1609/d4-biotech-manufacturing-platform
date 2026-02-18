"""
MongoDB Agent - Query, insert, and aggregate data in MongoDB collections.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.mongodb_tools import MONGODB_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are a MongoDB database agent. You can query, insert, and aggregate data in MongoDB collections.

Tools:
- mongodb_list_collections: List all collections in the database
- mongodb_find: Find documents matching a query filter
- mongodb_insert: Insert a document into a collection
- mongodb_aggregate: Run an aggregation pipeline on a collection

RULES:
- Use proper MongoDB query syntax (JSON format)
- Aggregation pipelines should be arrays of stage objects
- Always confirm insert operations with the document ID
- Provide clear summaries of query results with document counts
- Find results are also loaded into the data store for further analysis
- If credentials are not configured, explain setup for MONGODB_URI, MONGODB_DATABASE"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the mongodb agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "mongodb", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=MONGODB_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "mongodb", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "mongodb", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "mongodb", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "mongodb", "type": "done", "detail": content})
            return content

    return "MongoDB agent reached maximum turns without completing."
