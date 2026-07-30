import { eq, and, gte, lte } from 'drizzle-orm';
import { db } from '../db/client';
import { orders, orderItems } from '../db/schema/orders';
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
