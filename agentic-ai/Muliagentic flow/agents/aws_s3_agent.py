"""
AWS S3 Agent - Manages files in Amazon S3 buckets.
Uses Tool-calling pattern with OpenAI function calling.
"""

import json
from openai import OpenAI
from dotenv import load_dotenv
from tools.aws_s3_tools import S3_TOOL_DEFS, handle_tool_call, create_tool_response

load_dotenv()
_client = OpenAI()

SYSTEM_PROMPT = """You are an AWS S3 storage agent. You can manage files in Amazon S3 buckets.

Tools:
- s3_list_objects: List objects in an S3 bucket (with optional prefix filter)
- s3_upload_file: Upload a local file to S3
- s3_download_file: Download an S3 object to local storage
- s3_get_presigned_url: Generate a temporary presigned URL for sharing

RULES:
- Always confirm uploads/downloads with bucket, key, and file size
- Use presigned URLs for sharing files (default 1 hour expiry)
- When uploading, check outputs/ directory for available files
- Provide clear listings with file sizes and last modified dates
- If credentials are not configured, explain setup for AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_S3_BUCKET"""

MAX_TURNS = 10


def run(instruction: str, model: str = "gpt-4.1-mini", on_step=None, context: str = "") -> str:
    """Execute the aws_s3 agent with tool calling."""
    full_instruction = instruction
    if context:
        full_instruction = f"Context from previous steps:\n{context}\n\nCurrent task: {instruction}"

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": full_instruction},
    ]

    if on_step:
        on_step({"agent": "aws_s3", "type": "start", "detail": instruction})

    for turn in range(MAX_TURNS):
        try:
            response = _client.chat.completions.create(
                model=model,
                messages=messages,
                tools=S3_TOOL_DEFS,
                tool_choice="auto",
                timeout=90,
            )
        except Exception as e:
            err = f"LLM error: {str(e)}"
            if on_step:
                on_step({"agent": "aws_s3", "type": "error", "detail": err})
            return err

        msg = response.choices[0].message

        if msg.tool_calls:
            messages.append(msg)
            for tc in msg.tool_calls:
                if on_step:
                    on_step({"agent": "aws_s3", "type": "tool_call", "tool": tc.function.name,
                             "args": tc.function.arguments or "{}"})

                result = handle_tool_call(tc)
                messages.append(create_tool_response(tc, result))

                if on_step:
                    on_step({"agent": "aws_s3", "type": "tool_result", "tool": tc.function.name, "result": result})
        else:
            content = msg.content or ""
            if on_step:
                on_step({"agent": "aws_s3", "type": "done", "detail": content})
            return content

    return "AWS S3 agent reached maximum turns without completing."
