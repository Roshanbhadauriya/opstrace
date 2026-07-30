import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { payments } from '../db/schema/payments';
import { NotFoundError } from '../lib/errors';

export async function getPaymentByOrderId(orderId: string) {
  const [found] = await db.select().from(payments).where(eq(payments.orderId, orderId));
  if (!found) {
    throw new NotFoundError('Payment for Order', orderId);
  }
  return found;
}
