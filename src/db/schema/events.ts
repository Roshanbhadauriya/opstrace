import { pgTable, uuid, text, jsonb, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { orders } from './orders';
import { SourceSystem } from '../../types/domain';

export const sourceSystemEnum = pgEnum('source_system', [
  SourceSystem.ORDER,
  SourceSystem.PAYMENT,
  SourceSystem.INVENTORY,
  SourceSystem.FULFILLMENT,
  SourceSystem.ESCALATION,
]);

export const orderEvents = pgTable('order_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  sourceSystem: sourceSystemEnum('source_system').notNull(),
  eventType: text('event_type').notNull(),
  payload: jsonb('payload').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
