import { pgTable, uuid, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { orders } from './orders';
import { ShipmentStatus } from '../../types/domain';

export const shipmentStatusEnum = pgEnum('shipment_status', [
  ShipmentStatus.PENDING,
  ShipmentStatus.PACKED,
  ShipmentStatus.SHIPPED,
  ShipmentStatus.DELIVERED,
  ShipmentStatus.EXCEPTION,
]);

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  carrier: text('carrier').notNull(),
  status: shipmentStatusEnum('status').notNull().default(ShipmentStatus.PENDING),
  trackingNumber: text('tracking_number'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
