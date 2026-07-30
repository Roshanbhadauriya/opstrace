# opstrace-mcp — Stuck Order Diagnosis & Resolution MCP Server

`opstrace-mcp` is a Model Context Protocol (MCP) server built with **TypeScript**, **Node.js**, **Express**, **Drizzle ORM**, and **PostgreSQL (Neon)**. It equips AI ops agents (such as Claude Desktop) with single-workflow tools to diagnose stuck e-commerce orders across order, payment, inventory, and fulfillment systems, and execute guarded inventory releases.

---

## Architecture Overview

```
MCP Client (Claude Desktop / Remote MCP Client)
        │
        │ Streamable HTTP / SSE Transport
        ▼
Express HTTP Server (src/index.ts)
        │
        ▼
MCP SDK Server (src/mcp/server.ts)
        │
        ├── search_orders
        ├── get_order_timeline
        ├── get_payment_status
        ├── get_inventory_status
        ├── get_fulfillment_status
        └── release_stale_reservation (Guarded Write Action)
                │
                ▼
      Service Layer (src/services/*.ts)
                │
                ├── Business Invariants & Rules
                ├── Idempotency Check (src/lib/idempotency.ts)
                └── Event Logger (src/lib/eventLogger.ts)
                        │
                        ▼
      PostgreSQL / Neon DB (src/db/schema/*.ts)
```

---

## Key Business Rules & Guarded Actions

When `release_stale_reservation` is invoked with `confirm: true`, the service evaluates order state invariants:

1. **Order status is `cancelled` or `expired`**:
   - Inventory reservation status transitions `active` $\rightarrow$ `released`.
   - Stock is restored to `available_qty` on `inventory_items`.
   - Returns outcome: `released`.
2. **Order status is `paid` (or payment `captured`)**:
   - **Discrepancy detected**. Auto-releasing paid stock creates oversell risk.
   - Reservation transitions `active` $\rightarrow$ `escalated`.
   - System automatically generates a human review ticket in `escalations`.
   - Returns outcome: `escalated`.
3. **Order status is `pending` or other intermediate state**:
   - Order is still processing and not actionable for auto-release.
   - Action is rejected with an explanation.
   - Returns outcome: `rejected`.
4. **Idempotency**:
   - Repeated calls on an already-released or escalated reservation return previous state without double side-effects.

---

## MCP Tools Reference

| Tool Name | Type | Purpose | Parameters |
|---|---|---|---|
| `search_orders` | Read | Search orders by customer_id, order_id, status, or limit | `customerId?`, `orderId?`, `status?`, `limit?` |
| `get_order_timeline` | Read | Fetch merged chronological audit log of events across all systems | `orderId` |
| `get_payment_status` | Read | Check payment status and gateway reference | `orderId` |
| `get_inventory_status` | Read | Query stock levels or active inventory reservations | `sku?`, `orderId?` |
| `get_fulfillment_status` | Read | Fetch shipping status, carrier, and tracking number | `orderId` |
| `release_stale_reservation` | **Write (Guarded)** | Process stale reservation release or escalation | `reservationId`, `confirm: true` |

---

## Local Setup & Development

### Prerequisites
- Node.js v20+
- pnpm (`npm i -g pnpm`)
- PostgreSQL database (e.g. Neon DB instance or local Postgres)

### 1. Environment Configuration
Copy `.env.example` to `.env` and set your `DATABASE_URL`:
```bash
cp .env.example .env
```

```env
DATABASE_URL=postgres://user:password@ep-cool-host.neon.tech/opstrace?sslmode=require
PORT=3000
NODE_ENV=development
```

### 2. Push Schema & Seed Synthetic Data
```bash
pnpm db:push
pnpm seed
```

### 3. Run Development Server
```bash
pnpm dev
```
The server will start at `http://localhost:3000`.
- Health check: `GET http://localhost:3000/health`
- MCP SSE endpoint: `GET http://localhost:3000/sse`

---

## Running Tests

```bash
pnpm test
```

Runs the Vitest unit and integration test suite asserting on idempotency rules, schema validation, and MCP tool registrations.

---

## Deployment (Render & Neon)

1. Provision a free PostgreSQL database on [Neon](https://neon.tech) and copy the connection string (`DATABASE_URL`).
2. Deploy this repository to [Render](https://render.com) as a **Web Service**.
3. Set environment variable `DATABASE_URL` in the Render dashboard.
4. Run `pnpm db:push && pnpm seed` during build or via CLI connection.

> **Note on Render Free Tier**: Render web services spin down after 15 minutes of inactivity. Initial requests after spin-down will experience a brief cold-start delay (~30s).

---

## Next Steps & Production Considerations

- **Authentication**: Currently no auth on the MCP HTTP endpoint for take-home brief scope; add OAuth2 / Bearer JWT headers for production deployment.
- **Notification Integration**: Connect human escalations (`escalations` table) to Slack / PagerDuty webhooks.
