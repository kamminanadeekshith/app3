# Tap & Save

An AI-powered savings commitment platform. Every account gets four wallets —
**Main**, **Daily**, **Savings**, and **Emergency** — and each savings **Goal**
can run in **Normal** or **Strict** mode:

- **Normal Savings** — withdraw anytime, protected by a 4-digit wallet PIN.
- **Strict Savings** — withdrawals above a threshold (default **$100**)
  auto-transfer to Main. Withdrawals at or under the threshold are **blocked**
  until you upload a receipt/invoice, which is run through a simulated OCR +
  AI "essential vs. non-essential" review before you can confirm the transfer.

```
Login → Main Wallet → Savings
                         ├── Normal Savings  → verify PIN → withdraw anytime
                         └── Strict Savings  → enter amount → compare to threshold
                                                  ├── amount > threshold → auto-transfer to Main
                                                  └── amount ≤ threshold → upload receipt
                                                                             → OCR → AI analysis
                                                                                        ├── Essential → confirm → transfer
                                                                                        └── Non-essential → rejected
```

## Stack

| Layer      | Tech                                                             |
|------------|-------------------------------------------------------------------|
| Frontend   | Next.js 14 (App Router, TypeScript) + Tailwind CSS                |
| Backend    | FastAPI (Python) + SQLAlchemy                                     |
| Database   | PostgreSQL 15                                                     |
| MCP Server | NitroStack (`@nitrostack/core`) exposing 6 tools to NitroStudio    |

## Project layout

```
tap-and-save/
├── docker-compose.yml
├── backend/            FastAPI app, models, routers, simulated OCR/AI services
├── frontend/            Next.js app (login/register/dashboard/goals/strict-mode/chat)
└── mcp-server/          NitroStack MCP server (6 tools)
```

## Running it

1. Copy env files (defaults work out of the box for local dev):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. Start everything:
   ```bash
   docker-compose up --build
   ```
3. Open:
   - Frontend: http://localhost:3000
   - Backend docs (Swagger): http://localhost:8000/docs
   - MCP server (HTTP transport): http://localhost:3333

On first load you'll be redirected to `/register`. Registering creates all
four wallets automatically, including a hashed PIN for the Savings wallet.

## Demo script (for judges)

1. **Register** an account, setting a 4-digit savings PIN.
2. On **Dashboard**, use *Quick transfer* to move money `main → daily` (no PIN
   needed — only Savings withdrawals are gated).
3. On **Goals**, create a goal with **Strict Mode on** and a threshold (e.g.
   `$100`). You'll need some balance in Savings first — transfer some funds
   there via Quick Transfer (`main → savings`).
4. On **Strict Mode**, select the goal:
   - Try withdrawing **more** than the threshold → it auto-transfers to Main
     immediately.
   - Try withdrawing **at or under** the threshold → you're prompted to
     upload a receipt/invoice. Try a filename/mock file containing words like
     `hospital` or `pharmacy` (Essential → approved, then hit **Confirm
     transfer**) vs. `sneaker` or `concert` (Non-essential → rejected).
5. Visit **Ask Tap & Save** and ask "how are my goals doing?" or "what are my
   wallet balances?".

## How the OCR / AI analysis works

The spec calls for the backend to *simulate* sending uploaded documents to an
OCR MCP tool (`files_ocr_document`) and an AI analysis MCP tool
(`ai_analysis_request`). This build implements both ends:

- **`backend/app/services/mcp_client.py`** first tries the live MCP server at
  `MCP_SERVER_HTTP_URL` (set to `http://mcp-server:3333` in Docker Compose),
  and transparently falls back to a local, keyword-based simulation in
  `backend/app/services/simulate.py` if that call fails or isn't configured —
  so the demo always works, online or offline.
- **`mcp-server/src/tools/filesOcrDocument.ts`** and **`aiAnalysis.ts`**
  implement the same simulated logic as real NitroStack tools, so they show
  up and are independently callable from NitroStudio.

> Note: the MCP server's HTTP transport speaks the MCP protocol (JSON-RPC),
> not plain REST. The `mcp_client.py` bridge currently posts to simple REST
> paths as a placeholder for a full MCP client integration — wiring up a real
> MCP JSON-RPC client (e.g. `@modelcontextprotocol/sdk`'s client, or an HTTP
> MCP client in Python) is the natural next step if you want the backend to
> call the live tools end-to-end rather than falling back to simulation.

## NitroStack MCP tools

| Tool                          | Purpose                                                        |
|-------------------------------|------------------------------------------------------------------|
| `browser_verify_purchase`     | Checks an external purchase against Daily wallet budget + goals |
| `files_ocr_document`          | Simulated OCR extraction from a receipt/invoice                 |
| `ai_analysis_request`         | Essential vs. non-essential classification                      |
| `calendar_schedule_reminder`  | Registers a goal's target date for reminders                    |
| `notifications_send_alert`    | Simulated push/alert delivery                                   |
| `banking_wallet_action`       | Bridges to the backend's balance/transfer endpoints              |

### Connecting NitroStudio

1. Run `docker-compose up --build` (or just `cd mcp-server && npm run dev` for
   a faster local loop).
2. Open NitroStudio and point it at `http://localhost:3333` (HTTP transport).
3. All six tools above should appear with their input schemas for live testing.

## Database schema

`users`, `wallets` (main/daily/savings/emergency, with `pin_hash` on Savings),
`goals` (with `strict_mode`, `threshold`, `target_date`), `emergency_requests`
(OCR text, AI analysis, recommendation, status), `transactions`. See
`backend/app/models.py` for the full SQLAlchemy models — tables are created
automatically on backend startup.

## Known shortcuts (hackathon scope)

- CORS is wide open (`allow_origins=["*"]`) — fine for a demo, tighten for prod.
- The AI "essential" classifier is transparent keyword-matching rather than an
  LLM call, so judging results are reproducible and don't need an API key.
- No refresh tokens — JWTs are valid for 24h.
