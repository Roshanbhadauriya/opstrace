import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { shipments } from '../db/schema/shipments';
import { NotFoundError } from '../lib/errors';

export async function getShipmentByOrderId(orderId: string) {
  const [found] = await db.select().from(shipments).where(eq(shipments.orderId, orderId));
  if (!found) {
    throw new NotFoundError('Shipment for Order', orderId);
  }
  return found;
}
