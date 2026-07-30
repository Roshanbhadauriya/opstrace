# Product Decisions & Architectural Tradeoffs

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
- Prevents double-releasing inventory or generating duplicate escalation tickets.
