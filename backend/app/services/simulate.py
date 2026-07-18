"""
Simulated OCR + AI analysis used by the Strict Savings emergency workflow.

In a real deployment these calls would be delegated to the NitroStack MCP
server's `files_ocr_document` and `ai_analysis_request` tools (see
mcp-server/src/tools). For the hackathon build we keep a fast, dependency-free
simulation here so the demo works offline and deterministically, and route
through `mcp_client.py` so swapping in the live MCP server later is a
one-line change.
"""
import random

ESSENTIAL_KEYWORDS = [
    "hospital", "clinic", "medical", "medicine", "pharmacy", "doctor",
    "surgery", "ambulance", "dental", "emergency room", "er visit",
    "repair", "plumb", "electrician", "rent", "utility", "electric bill",
    "water bill", "insurance", "school fee", "tuition", "prescription",
]

NON_ESSENTIAL_KEYWORDS = [
    "concert", "game console", "playstation", "xbox", "sneaker", "sneakers",
    "designer", "luxury", "jewelry", "casino", "bet", "vacation", "spa",
    "cosmetic", "gadget", "electronics store", "streaming", "liquor", "bar tab",
]

MERCHANTS = [
    "City General Hospital", "QuickFix Plumbing Co.", "GreenLeaf Pharmacy",
    "Sunrise Electric Utility", "Nova Electronics Store", "Prime Sneaker Outlet",
    "Everyday Dental Clinic", "Skyline Apartments (Rent)", "Trendy Luxury Boutique",
]


def simulate_ocr_extraction(filename: str, amount: float) -> str:
    """Fabricates a plausible receipt/invoice text block from an uploaded filename.

    A real integration would forward the uploaded file's bytes to the
    `files_ocr_document` MCP tool and return its extracted text verbatim.
    """
    lower = filename.lower()
    merchant = next(
        (m for m in MERCHANTS if any(k in lower for k in m.lower().split())),
        None,
    )
    if not merchant:
        merchant = random.choice(MERCHANTS)

    return (
        f"Merchant: {merchant}\n"
        f"Amount Due: ₹{amount:.2f}\n"
        f"Date: (extracted from document)\n"
        f"Reference: INV-{random.randint(100000, 999999)}\n"
        f"Item description: (auto-extracted from receipt/invoice image)"
    )


def simulate_ai_analysis(extracted_text: str, filename: str, amount: float) -> dict:
    """Classifies extracted text as Essential vs Non-Essential.

    A real integration would forward `extracted_text` to the
    `ai_analysis_request` MCP tool, which would return a structured
    recommendation from an LLM. Here we use transparent keyword heuristics so
    the judging demo is explainable and reproducible.
    """
    haystack = f"{extracted_text} {filename}".lower()

    essential_hits = [k for k in ESSENTIAL_KEYWORDS if k in haystack]
    non_essential_hits = [k for k in NON_ESSENTIAL_KEYWORDS if k in haystack]

    if essential_hits and not non_essential_hits:
        recommendation = "essential"
        reasoning = (
            f"Detected essential-spending indicators ({', '.join(essential_hits[:3])}). "
            "This matches patterns for medical, housing, or repair emergencies, "
            "so releasing funds is recommended."
        )
    elif non_essential_hits:
        recommendation = "non_essential"
        reasoning = (
            f"Detected discretionary-spending indicators ({', '.join(non_essential_hits[:3])}). "
            "This does not match a genuine emergency pattern, so the withdrawal "
            "is not recommended while Strict Mode is active."
        )
    else:
        # Ambiguous: fall back to a mild heuristic on amount vs. small threshold.
        recommendation = "essential" if amount <= 50 else "non_essential"
        reasoning = (
            "No strong keywords detected in the document. Falling back to a "
            "conservative amount-based heuristic for this demo."
        )

    return {
        "recommendation": recommendation,
        "analysis": reasoning,
    }
