import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { inventoryItems, inventoryReservations } from '../db/schema/inventory';
import { orders } from '../db/schema/orders';
import { payments } from '../db/schema/payments';
import { OrderStatus, PaymentStatus, ReservationStatus, SourceSystem, ReleaseResult } from '../types/domain';
import { NotFoundError, ValidationError } from '../lib/errors';
import { evaluateReservationIdempotency } from '../lib/idempotency';
import { logOrderEvent } from '../lib/eventLogger';
import { createEscalation } from './escalationService';

export async function getAllInventoryItems(options: { limit?: number; offset?: number } = {}) {
  const limit = Math.min(Math.max(options.limit || 20, 1), 100);
  const offset = Math.max(options.offset || 0, 0);

  const items = await db
    .select()
    .from(inventoryItems)
    .limit(limit)
    .offset(offset);

  return items.map((item) => ({
    ...item,
    isLowStock: item.availableQty <= 5,
  }));
}

export async function getInventoryBySku(sku: string) {
  const [found] = await db.select().from(inventoryItems).where(eq(inventoryItems.sku, sku));
  if (!found) {
    throw new NotFoundError('InventoryItem', sku);
  }
  return found;
}

export async function getReservationsByOrderId(orderId: string) {
  const reservations = await db
    .select()
    .from(inventoryReservations)
    .where(eq(inventoryReservations.orderId, orderId));
  return reservations;
}

export async function getReservationById(reservationId: string) {
  const [found] = await db
    .select()
    .from(inventoryReservations)
    .where(eq(inventoryReservations.id, reservationId));
  if (!found) {
    throw new NotFoundError('InventoryReservation', reservationId);
  }
  return found;
}

export async function processStaleReservationRelease(
  reservationId: string,
  confirm: boolean
): Promise<ReleaseResult> {
  if (!confirm) {
    throw new ValidationError("Param 'confirm' must be true to process reservation action.");
  }

  const reservation = await getReservationById(reservationId);
  const idempotency = evaluateReservationIdempotency(reservation.status as ReservationStatus);

  // Idempotency checks
  if (idempotency.isAlreadyReleased) {
    return {
      outcome: 'released',
      reservationId: reservation.id,
      orderId: reservation.orderId,
      message: 'Reservation has already been released (idempotent response).',
      previousStatus: ReservationStatus.RELEASED,
      newStatus: ReservationStatus.RELEASED,
    };
  }

  if (idempotency.isAlreadyEscalated) {
    return {
      outcome: 'escalated',
      reservationId: reservation.id,
      orderId: reservation.orderId,
      message: 'Reservation has already been escalated to a human agent (idempotent response).',
      previousStatus: ReservationStatus.ESCALATED,
      newStatus: ReservationStatus.ESCALATED,
    };
  }

  // Fetch associated order & payment records
  const [order] = await db.select().from(orders).where(eq(orders.id, reservation.orderId));
  if (!order) {
    throw new NotFoundError('Order', reservation.orderId);
  }

  const paymentList = await db.select().from(payments).where(eq(payments.orderId, reservation.orderId));
  const payment = paymentList[0];

  // Evaluate Guarded Rules
  const isOrderCancelledOrExpired =
    order.status === OrderStatus.CANCELLED || order.status === OrderStatus.EXPIRED;
  const isOrderPaid =
    order.status === OrderStatus.PAID || (payment && payment.status === PaymentStatus.CAPTURED);

  // CASE 1: Order is Cancelled or Expired -> Safe Auto-Release
  if (isOrderCancelledOrExpired) {
    return await db.transaction(async (tx) => {
      // 1. Update reservation status to RELEASED
      await tx
        .update(inventoryReservations)
        .set({
          status: ReservationStatus.RELEASED,
          releasedAt: new Date(),
        })
        .where(eq(inventoryReservations.id, reservation.id));

      // 2. Return inventory stock (decrease reserved_qty, increase available_qty)
      await tx
        .update(inventoryItems)
        .set({
          reservedQty: sql`GREATEST(0, ${inventoryItems.reservedQty} - ${reservation.quantity})`,
          availableQty: sql`${inventoryItems.availableQty} + ${reservation.quantity}`,
        })
        .where(eq(inventoryItems.sku, reservation.sku));

      // 3. Log event in audit trail
      await logOrderEvent(
        {
          orderId: order.id,
          sourceSystem: SourceSystem.INVENTORY,
          eventType: 'reservation_released',
          payload: {
            reservationId: reservation.id,
            sku: reservation.sku,
            quantity: reservation.quantity,
            reason: `Auto-released due to order ${order.status} state`,
          },
        },
        tx
      );

      return {
        outcome: 'released',
        reservationId: reservation.id,
        orderId: order.id,
        message: `Successfully released ${reservation.quantity} unit(s) of ${reservation.sku} back to available inventory for ${order.status} order ${order.id}.`,
        previousStatus: ReservationStatus.ACTIVE,
        newStatus: ReservationStatus.RELEASED,
      };
    });
  }

  // CASE 2: Order is Paid -> Discrepancy -> MUST Escalate to Human
  if (isOrderPaid) {
    return await db.transaction(async (tx) => {
      // 1. Update reservation status to ESCALATED
      await tx
        .update(inventoryReservations)
        .set({ status: ReservationStatus.ESCALATED })
        .where(eq(inventoryReservations.id, reservation.id));

      // 2. Create escalation record
      const escalation = await createEscalation(
        {
          orderId: order.id,
          reservationId: reservation.id,
          reason: `Discrepancy: Order is paid but active inventory reservation ${reservation.id} was flagged as stale. Escalated to prevent potential oversell.`,
        },
        tx
      );

      return {
        outcome: 'escalated',
        reservationId: reservation.id,
        orderId: order.id,
        escalationId: escalation.id,
        message: `Order ${order.id} is PAID. Auto-releasing paid stock poses oversell risk. Escalation ticket ${escalation.id} created for human review.`,
        previousStatus: ReservationStatus.ACTIVE,
        newStatus: ReservationStatus.ESCALATED,
      };
    });
  }

  // CASE 3: Order is in an intermediate state (e.g. PENDING) -> Action Rejected
  return {
    outcome: 'rejected',
    reservationId: reservation.id,
    orderId: order.id,
    message: `Cannot release reservation ${reservation.id}. Order ${order.id} is in status '${order.status}' which is still processing and not actionable for auto-release.`,
    previousStatus: reservation.status,
    newStatus: reservation.status,
  };
}
