import { eq, asc } from 'drizzle-orm';
import { db } from '../db/client';
import { orderEvents } from '../db/schema/events';
import { getOrderWithItems } from './orderService';

export async function getMergedTimelineForOrder(orderId: string) {
  // Ensure order exists
  const orderDetails = await getOrderWithItems(orderId);

  // Fetch all order_events sorted chronologically ascending
  const events = await db
    .select()
    .from(orderEvents)
    .where(eq(orderEvents.orderId, orderId))
    .orderBy(asc(orderEvents.createdAt));

  return {
    orderId: orderDetails.id,
    customerId: orderDetails.customerId,
    orderStatus: orderDetails.status,
    totalAmount: orderDetails.totalAmount,
    itemsCount: orderDetails.items.length,
    eventsCount: events.length,
    timeline: events.map((e) => ({
      eventId: e.id,
      timestamp: e.createdAt,
      sourceSystem: e.sourceSystem,
      eventType: e.eventType,
      details: e.payload,
    })),
  };
}
