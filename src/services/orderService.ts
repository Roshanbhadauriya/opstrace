import { eq, and, gte, lte } from 'drizzle-orm';
import { db } from '../db/client';
import { orders, orderItems } from '../db/schema/orders';
import { inventoryReservations } from '../db/schema/inventory';
import { escalations } from '../db/schema/escalations';
import { OrderStatus } from '../types/domain';
import { NotFoundError } from '../lib/errors';

export interface SearchOrdersFilter {
  customerId?: string;
  orderId?: string;
  status?: OrderStatus;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
}

export async function searchOrders(filter: SearchOrdersFilter) {
  const conditions = [];

  if (filter.orderId) {
    conditions.push(eq(orders.id, filter.orderId));
  }
  if (filter.customerId) {
    conditions.push(eq(orders.customerId, filter.customerId));
  }
  if (filter.status) {
    conditions.push(eq(orders.status, filter.status));
  }
  if (filter.startDate) {
    conditions.push(gte(orders.createdAt, filter.startDate));
  }
  if (filter.endDate) {
    conditions.push(lte(orders.createdAt, filter.endDate));
  }

  const query = db
    .select()
    .from(orders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(filter.limit || 20);

  const results = await query;
  return results;
}

export async function getOrderById(orderId: string) {
  const [found] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!found) {
    throw new NotFoundError('Order', orderId);
  }
  return found;
}

export async function getOrderWithItems(orderId: string) {
  const order = await getOrderById(orderId);
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { ...order, items };
}

export async function getOperationsSummary() {
  const allOrders = await db.select().from(orders);
  const statusCounts: Record<string, number> = {};
  let totalRevenue = 0;

  for (const order of allOrders) {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    totalRevenue += parseFloat(order.totalAmount || '0');
  }

  // Count reservations by status
  const allReservations = await db.select().from(inventoryReservations);
  const reservationCounts: Record<string, number> = {};
  let stuckReservationsCount = 0;

  for (const res of allReservations) {
    reservationCounts[res.status] = (reservationCounts[res.status] || 0) + 1;
    // Check if reservation is active on a cancelled/expired order
    const matchingOrder = allOrders.find((o) => o.id === res.orderId);
    if (
      res.status === 'active' &&
      matchingOrder &&
      (matchingOrder.status === 'cancelled' || matchingOrder.status === 'expired')
    ) {
      stuckReservationsCount++;
    }
  }

  const allEscalations = await db.select().from(escalations);

  return {
    totalOrders: allOrders.length,
    ordersByStatus: statusCounts,
    totalRevenueFormatted: `$${totalRevenue.toFixed(2)}`,
    reservationsByStatus: reservationCounts,
    stuckReservationsRequiringAction: stuckReservationsCount,
    escalationTicketsCount: allEscalations.length,
    systemHealth: 'OPERATIONAL',
  };
}
