# Product Decisions, Failure Modes & Architectural Tradeoffs

## 1. Guarded Action Strategy for Stuck Orders

### Why Auto-Release for Cancelled / Expired Orders?
- **Business Rationale**: When an order status is `cancelled` or `expired`, there is no monetary commitment or customer expectation tied to the reserved stock.
- **Risk Level**: Extremely low and completely reversible.
- **Automated Workflow**: Returning reserved stock to `available_qty` frees inventory immediately for active customers without manual intervention.

### Why Escalate Paid Orders?
- **Business Rationale**: A `paid` order (or payment `captured`) has customer funds attached and represents an active revenue item.
- **Risk Level**: High risk. Auto-releasing reserved inventory for a paid order risks selling stock out from under a paying customer (overselling).
- **Guarded Outcome**: The system automatically halts auto-release, creates a structured `escalations` ticket (`pending_review`), and logs an event in the audit trail.

---

## 2. Layered Service Architecture

- **Tool Adapters as Thin Wrappers**: MCP tool handlers in `src/mcp/tools/*.ts` do not execute SQL or contain raw business logic. They strictly validate input parameters using Zod, pass typed arguments to the service layer in `src/services/`, and format output for MCP clients.
- **Database Abstraction**: `Drizzle ORM` + `postgres` JS driver provides compile-time type safety for PostgreSQL without the heavy overhead of ORMs like Prisma.

---

## 3. Merged Audit Trail (`order_events`)

- A single, immutable `order_events` table aggregates state transitions across 5 domain systems: `order`, `payment`, `inventory`, `fulfillment`, and `escalation`.
- `get_order_timeline` queries this single table to reconstruct chronological timelines instantly instead of making costly 5-way joins across multiple microservice databases.

---

## 4. Idempotent Operations

- Re-invoking `release_stale_reservation` on an already released or escalated reservation returns a deterministic response detailing the prior action.
- Prevents double-releasing inventory or generating duplicate escalation tickets under AI retries or loop invocations.

---

## 5. Failure Mode & Safety Design Judgment

### Failure Mode 1: Financial & Inventory Oversell Protection
- Automatic stock release is **strictly forbidden** for `PAID` orders.
- Mandatory `confirm: true` parameter validated by Zod schema before any write handler is invoked.

### Failure Mode 2: Concurrent Race Conditions & Negative Stock
- Stock replenishment occurs inside ACID PostgreSQL transactions (`db.transaction`).
- Uses atomic SQL expressions (`GREATEST(0, reserved_qty - qty)` and `available_qty + qty`) so stock quantities can **never become negative**.

### Failure Mode 3: DB Connection / Network Outage
- Errors are caught and returned in structured error JSON payloads rather than crashing Node processes or outputting raw stack traces over standard protocol streams.

---

## 6. Verification Evidence & LLM Supervision Rationale

### Empirical Verification Evidence
- **Automated Vitest Suite (`pnpm test`)**: 16 unit and integration tests covering Zod input schemas, pagination limits (`max 50/100`), idempotency state machine, and tool registration.
- **Protocol Stream Cleanliness**: `stdio` transport verified with zero stdout stream pollution (all logger output routed strictly to `process.stderr`).
- **End-to-End Scenarios**: Tested against 5 live database scenarios in Neon PostgreSQL.

### Responsible Supervision of LLMs
- AI models interact with the system strictly through **strongly typed Zod schemas**.
- The AI model cannot execute raw SQL commands or bypass business invariants — the service layer acts as a strict guardrail gatekeeper.

---

## 7. Recommended Architectural Improvements (Caching & Resiliency)

### 1. In-Memory / Redis Caching for Read Tools
- **Concept**: Implement a 15-second TTL cache (or Redis layer) for high-frequency read tools (`list_all_inventory`, `get_operations_summary`).
- **Downtime Fallback (Circuit Breaker)**: If PostgreSQL experiences a temporary outage, the cache serves the **last known healthy snapshot** with a `stale_data_warning: true` header. This allows the AI agent to answer inventory and order status questions even during database downtime!
- **Invalidation**: Automatically flush cache keys whenever a write action (`release_stale_reservation`) occurs.

### 2. Real-Time Webhook Notifications
- Integrate human review escalations (`escalations` table) with Slack / PagerDuty webhooks so human operations managers are notified instantly when a paid order is flagged.
