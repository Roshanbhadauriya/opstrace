import { pgTable, uuid, text, integer, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { orders } from './orders';
import { ReservationStatus } from '../../types/domain';

export const reservationStatusEnum = pgEnum('reservation_status', [
  ReservationStatus.ACTIVE,
  ReservationStatus.RELEASED,
  ReservationStatus.ESCALATED,
]);

export const inventoryItems = pgTable('inventory_items', {
  sku: text('sku').primaryKey(),
  name: text('name').notNull(),
  availableQty: integer('available_qty').notNull().default(0),
  reservedQty: integer('reserved_qty').notNull().default(0),
});

export const inventoryReservations = pgTable('inventory_reservations', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  sku: text('sku').notNull().references(() => inventoryItems.sku),
  quantity: integer('quantity').notNull(),
  status: reservationStatusEnum('status').notNull().default(ReservationStatus.ACTIVE),
  reason: text('reason').notNull().default('order_placed'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  releasedAt: timestamp('released_at', { withTimezone: true }),
});
