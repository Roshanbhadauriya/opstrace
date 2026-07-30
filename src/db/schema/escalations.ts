import { pgTable, uuid, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { orders } from './orders';
import { inventoryReservations } from './inventory';
import { EscalationStatus } from '../../types/domain';

export const escalationStatusEnum = pgEnum('escalation_status', [
  EscalationStatus.PENDING_REVIEW,
  EscalationStatus.RESOLVED,
]);

export const escalations = pgTable('escalations', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  reservationId: uuid('reservation_id').notNull().references(() => inventoryReservations.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  status: escalationStatusEnum('status').notNull().default(EscalationStatus.PENDING_REVIEW),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
