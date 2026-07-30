# opstrace-mcp — AI Agent Context & Action Plan

This document serves as the single source of truth for all AI agents working on `opstrace-mcp`. It outlines the problem scope, invariants, architecture, entity relationships, MCP tools, and a granular step-by-step implementation plan.

---

## 1. Problem & Business Context

### Use Case
An Ops Agent (AI assistant or human agent using an MCP client like Claude Desktop) receives customer complaints such as *"My order hasn't shipped yet."*

### Goal
Instead of manually checking separate database tables, microservices, or asking software engineers, the AI client invokes MCP tools exposed by `opstrace-mcp` to:
1. Fetch consolidated order, payment, inventory, and shipment states.
2. Merge event history into a single, unified timeline (`get_order_timeline`).
3. Diagnose the root cause of stuck orders (e.g., stale stock reservation holding inventory for a cancelled order).
4. Take a **guarded write action** (`release_stale_reservation`) if safety invariants are met, or escalate to a human.

### Guarded Action Business Rules (CRITICAL)
- **Auto-Release Allowed**: Order status is `cancelled` or `expired` AND inventory reservation is `active`. Inventory can be safely returned to `available_qty` and reservation marked `released`.
- **Discrepancy / Escalate to Human**: Order status is `paid` (or payment `captured`) AND inventory reservation is `active`. High business risk (revenue attached, potential oversell). The system MUST create an `escalation` record and mark reservation `escalated`. Never auto-release.
- **Not Actionable / Reject**: Order status is `pending` or other intermediate states. Reject with an explicit explanation for the ops agent.
- **Idempotency**: Executing `release_stale_reservation` multiple times on the same reservation MUST be idempotent (no double releasing, no duplicate escalations, returns identical result).

---

## 2. Technical Stack & Architectural Principles

### Tech Stack
- **Language**: TypeScript (strict mode, Node 20+)
- **Protocol / SDK**: `@modelcontextprotocol/sdk` over Streamable HTTP transport
- **Server**: Express wrapped around MCP Transport + `/health` route
- **Database / ORM**: PostgreSQL (Neon-compatible) via Drizzle ORM (`drizzle-orm` + `drizzle-kit`)
- **Validation**: Zod (100% of tool inputs validated with Zod)
- **Testing**: Vitest (Unit & Integration tests)
- **Package Manager**: pnpm

### Architecture Rules
1. **Strict Service Layer Separation**: MCP tool handlers (`src/mcp/tools/*.ts`) are thin adapters. They validate inputs with Zod, invoke services in `src/services/*.ts`, and format responses for MCP. Direct DB access inside tool handlers is strictly forbidden.
2. **File Size Limit**: No file should exceed ~300 lines. Split schemas, tools, and services logically into distinct modular files.
3. **Unified Audit Trail (`order_events`)**: Every state transition across orders, payments, inventory, shipments, and escalations must emit an event to `order_events` using `src/lib/eventLogger.ts`.
4. **Idempotent Writes**: All write operations must be safely re-runnable without unintended side-effects.

---

## 3. Data Model & Database Schema

### Database Tables (`src/db/schema/`)

1. **`orders`** (`src/db/schema/orders.ts`):
   - `id`: UUID (PK)
   - `customer_id`: UUID
   - `status`: Enum (`pending`, `paid`, `packed`, `shipped`, `delivered`, `cancelled`, `expired`, `refunded`)
   - `total_amount`: numeric(10,2)
   - `created_at`, `updated_at`: timestamptz

2. **`order_items`** (`src/db/schema/orders.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `sku`: Text
   - `quantity`: Integer
   - `unit_price`: numeric(10,2)

3. **`payments`** (`src/db/schema/payments.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `status`: Enum (`pending`, `authorized`, `captured`, `failed`, `refunded`)
   - `amount`: numeric(10,2)
   - `gateway_ref`: Text
   - `created_at`, `updated_at`: timestamptz

4. **`inventory_items`** (`src/db/schema/inventory.ts`):
   - `sku`: Text (PK)
   - `name`: Text
   - `available_qty`: Integer
   - `reserved_qty`: Integer

5. **`inventory_reservations`** (`src/db/schema/inventory.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `sku`: Text (FK -> inventory_items.sku)
   - `quantity`: Integer
   - `status`: Enum (`active`, `released`, `escalated`)
   - `reason`: Text
   - `created_at`: timestamptz
   - `released_at`: timestamptz (nullable)

6. **`shipments`** (`src/db/schema/shipments.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `carrier`: Text
   - `status`: Enum (`pending`, `packed`, `shipped`, `delivered`, `exception`)
   - `tracking_number`: Text
   - `updated_at`: timestamptz

7. **`order_events`** (`src/db/schema/events.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `source_system`: Enum (`order`, `payment`, `inventory`, `fulfillment`, `escalation`)
   - `event_type`: Text (e.g. `order_created`, `payment_captured`, `reservation_released`, `order_escalated`)
   - `payload`: JSONB
   - `created_at`: timestamptz

8. **`escalations`** (`src/db/schema/escalations.ts`):
   - `id`: UUID (PK)
   - `order_id`: UUID (FK -> orders.id)
   - `reservation_id`: UUID (FK -> inventory_reservations.id)
   - `reason`: Text
   - `status`: Enum (`pending_review`, `resolved`)
   - `created_at`: timestamptz

---

## 4. MCP Tools Specification

| Tool Name | Type | Purpose | Inputs | Key Behavior |
|---|---|---|---|---|
| `search_orders` | Read | Search orders by customer ID, status, order ID, or date range | `customer_id?`, `order_id?`, `status?`, `limit?` | Returns list of matching order summaries |
| `get_order_timeline` | Read | Synthesizes chronologically ordered audit log for an order | `order_id` (UUID) | Merges `order_events` from all systems |
| `get_payment_status` | Read | Fetch payment history and gateway status | `order_id` (UUID) | Returns status, gateway_ref, amounts |
| `get_inventory_status` | Read | Check stock levels & active reservations for SKU/order | `sku?`, `order_id?` | Shows stock metrics and reservation states |
| `get_fulfillment_status` | Read | Check shipping status and tracking details | `order_id` (UUID) | Returns carrier, shipment status, tracking |
| `release_stale_reservation` | **Write (Guarded)** | Release held stock for cancelled/expired orders or escalate | `reservation_id` (UUID), `confirm` (boolean) | Evaluates invariants; returns `released`, `escalated`, or `rejected` |

---

## 5. Detailed Step-by-Step Implementation Roadmap

### Step 1: Configuration & Base Infrastructure
- [ ] 1.1 Create `src/config/env.ts` using Zod to validate `DATABASE_URL`, `PORT`, `NODE_ENV`.
- [ ] 1.2 Define domain types and enums in `src/types/domain.ts`.
- [ ] 1.3 Create typed error classes (`NotFoundError`, `ValidationError`, `InvariantViolationError`) in `src/lib/errors.ts`.
- [ ] 1.4 Create standard logging wrapper in `src/lib/logger.ts`.

### Step 2: Database Layer & Schemas (Drizzle ORM)
- [ ] 2.1 Set up `drizzle.config.ts` configured for PostgreSQL / Neon.
- [ ] 2.2 Create DB connection client in `src/db/client.ts` using `postgres` driver and Drizzle.
- [ ] 2.3 Create schema files:
  - `src/db/schema/orders.ts` (`orders`, `order_items`)
  - `src/db/schema/payments.ts` (`payments`)
  - `src/db/schema/inventory.ts` (`inventory_items`, `inventory_reservations`)
  - `src/db/schema/shipments.ts` (`shipments`)
  - `src/db/schema/events.ts` (`order_events`)
  - `src/db/schema/escalations.ts` (`escalations`)
  - `src/db/schema/index.ts` (barrel export)
- [ ] 2.4 Generate initial SQL migrations via `pnpm drizzle-kit generate`.

### Step 3: Event Logging & Cross-Cutting Utilities
- [ ] 3.1 Implement `src/lib/eventLogger.ts` to insert rows into `order_events`.
- [ ] 3.2 Implement `src/lib/idempotency.ts` for safe idempotent updates.

### Step 4: Synthetic Seed Data Generator
- [ ] 4.1 Create `src/db/seed.ts` to populate realistic test scenarios:
  - Scenario A: Order cancelled, active reservation stuck (candidate for auto-release).
  - Scenario B: Order paid, active reservation stuck (candidate for escalation).
  - Scenario C: Order pending, normal state (rejected for action).
  - Scenario D: Order shipped & delivered normally.
- [ ] 4.2 Create script entry in `scripts/seed.ts` and `package.json` (`pnpm seed`).

### Step 5: Service Layer Business Logic
- [ ] 5.1 `src/services/orderService.ts`: `searchOrders`, `getOrderById`, `getOrderWithItems`.
- [ ] 5.2 `src/services/paymentService.ts`: `getPaymentByOrderId`.
- [ ] 5.3 `src/services/inventoryService.ts`: `getInventoryBySku`, `getReservationsByOrderId`, `releaseReservation`.
- [ ] 5.4 `src/services/fulfillmentService.ts`: `getShipmentByOrderId`.
- [ ] 5.5 `src/services/timelineService.ts`: `getMergedTimelineForOrder`.
- [ ] 5.6 `src/services/escalationService.ts`: `createEscalation`.

### Step 6: MCP Tool Registration & Handlers
- [ ] 6.1 Define Zod schemas in `src/mcp/schemas/toolInputs.ts` and `src/mcp/schemas/toolOutputs.ts`.
- [ ] 6.2 Implement individual tool handler modules:
  - `src/mcp/tools/searchOrders.ts`
  - `src/mcp/tools/getOrderTimeline.ts`
  - `src/mcp/tools/getPaymentStatus.ts`
  - `src/mcp/tools/getInventoryStatus.ts`
  - `src/mcp/tools/getFulfillmentStatus.ts`
  - `src/mcp/tools/releaseStaleReservation.ts`
- [ ] 6.3 Aggregator in `src/mcp/tools/index.ts` and server init in `src/mcp/server.ts`.

### Step 7: Express Server & Transport Integration
- [ ] 7.1 Wire Express server in `src/index.ts` with MCP Streamable HTTP transport and `/health` route.

### Step 8: Comprehensive Testing
- [ ] 8.1 Write unit tests for `inventoryService` and `releaseStaleReservation` rules (`tests/unit/releaseStaleReservation.test.ts`).
- [ ] 8.2 Write unit tests for `timelineService` chronologically merged timeline (`tests/unit/timelineService.test.ts`).
- [ ] 8.3 Write integration test for HTTP MCP endpoint (`tests/integration/mcpEndpoint.test.ts`).

### Step 9: Documentation, Docker & Deployment
- [ ] 9.1 Create `Dockerfile` and `.env.example`.
- [ ] 9.2 Create `docs/PRODUCT_DECISIONS.md` & `docs/AI_WORKLOG.md`.
- [ ] 9.3 Polish `README.md` with setup instructions, architecture diagram, Render deployment details, and cold-start notes.
