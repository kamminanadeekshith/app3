"""
Thin wrapper around the NitroStack MCP server tools used by the emergency
withdrawal workflow. Point MCP_SERVER_HTTP_URL at the mcp-server container's
HTTP transport to use the real tools; otherwise this falls back to the local
simulation in simulate.py so the app runs standalone.
"""
import os

import httpx

from . import simulate

MCP_SERVER_HTTP_URL = os.getenv("MCP_SERVER_HTTP_URL", "")  # e.g. http://mcp-server:3333
MCP_TIMEOUT_SECONDS = 3.0


async def call_ocr_document(filename: str, amount: float) -> str:
    """Calls the files_ocr_document MCP tool if configured, else simulates it."""
    if MCP_SERVER_HTTP_URL:
        try:
            async with httpx.AsyncClient(timeout=MCP_TIMEOUT_SECONDS) as client:
                resp = await client.post(
                    f"{MCP_SERVER_HTTP_URL}/tools/files_ocr_document",
                    json={"filename": filename, "amount": amount},
                )
                resp.raise_for_status()
                data = resp.json()
                if "extracted_text" in data:
                    return data["extracted_text"]
        except Exception:
            pass  # fall through to local simulation
    return simulate.simulate_ocr_extraction(filename, amount)


async def call_ai_analysis(extracted_text: str, filename: str, amount: float) -> dict:
    """Calls the ai_analysis_request MCP tool if configured, else simulates it."""
    if MCP_SERVER_HTTP_URL:
        try:
            async with httpx.AsyncClient(timeout=MCP_TIMEOUT_SECONDS) as client:
                resp = await client.post(
                    f"{MCP_SERVER_HTTP_URL}/tools/ai_analysis_request",
                    json={"extracted_text": extracted_text, "amount": amount},
                )
                resp.raise_for_status()
                data = resp.json()
                if "recommendation" in data:
                    return data
        except Exception:
            pass  # fall through to local simulation
    return simulate.simulate_ai_analysis(extracted_text, filename, amount)
