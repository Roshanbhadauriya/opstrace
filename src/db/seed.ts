import { db } from './client';
import { orders, orderItems } from './schema/orders';
import { payments } from './schema/payments';
import { inventoryItems, inventoryReservations } from './schema/inventory';
import { shipments } from './schema/shipments';
import { orderEvents } from './schema/events';
import { OrderStatus, PaymentStatus, ReservationStatus, ShipmentStatus, SourceSystem } from '../types/domain';
import { logger } from '../lib/logger';

export async function seedDatabase() {
  logger.info('Starting synthetic seed data insertion...');

  // Clean existing tables (in reverse FK order)
  await db.delete(orderEvents);
  await db.delete(shipments);
  await db.delete(inventoryReservations);
  await db.delete(payments);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(inventoryItems);

  // 1. Seed Inventory Items
  const items = await db.insert(inventoryItems).values([
    { sku: 'SKU-KEYBOARD-01', name: 'Wireless Mechanical Keyboard', availableQty: 15, reservedQty: 3 },
    { sku: 'SKU-MOUSE-02', name: 'Ergonomic Gaming Mouse', availableQty: 40, reservedQty: 5 },
    { sku: 'SKU-MONITOR-03', name: '4K UltraHD Monitor 27"', availableQty: 2, reservedQty: 2 },
    { sku: 'SKU-HEADSET-04', name: 'Noise-Canceling Studio Headset', availableQty: 10, reservedQty: 1 },
  ]).returning();
  logger.info(`Inserted ${items.length} inventory items.`);

  const customerIdA = 'a1b2c3d4-0000-4000-8000-000000000001';
  const customerIdB = 'a1b2c3d4-0000-4000-8000-000000000002';
  const customerIdC = 'a1b2c3d4-0000-4000-8000-000000000003';
  const customerIdD = 'a1b2c3d4-0000-4000-8000-000000000004';
  const customerIdE = 'a1b2c3d4-0000-4000-8000-000000000005';

  // Scenario A: CANCELLED order with stuck ACTIVE reservation (Safe for auto-release)
  const [orderA] = await db.insert(orders).values({
    customerId: customerIdA,
    status: OrderStatus.CANCELLED,
    totalAmount: '149.99',
    createdAt: new Date(Date.now() - 3 * 86400 * 1000),
  }).returning();

  await db.insert(orderItems).values({
    orderId: orderA.id,
    sku: 'SKU-KEYBOARD-01',
    quantity: 1,
    unitPrice: '149.99',
  });

  await db.insert(payments).values({
    orderId: orderA.id,
    status: PaymentStatus.FAILED,
    amount: '149.99',
    gatewayRef: 'pay_failed_ref_101',
  });

  const [resA] = await db.insert(inventoryReservations).values({
    orderId: orderA.id,
    sku: 'SKU-KEYBOARD-01',
    quantity: 1,
    status: ReservationStatus.ACTIVE,
    reason: 'order_placed',
    createdAt: new Date(Date.now() - 3 * 86400 * 1000),
  }).returning();

  await db.insert(orderEvents).values([
    {
      orderId: orderA.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_placed',
      payload: { status: 'pending', total: '149.99' },
      createdAt: new Date(Date.now() - 3 * 86400 * 1000),
    },
    {
      orderId: orderA.id,
      sourceSystem: SourceSystem.INVENTORY,
      eventType: 'inventory_reserved',
      payload: { sku: 'SKU-KEYBOARD-01', qty: 1, reservationId: resA.id },
      createdAt: new Date(Date.now() - 3 * 86400 * 1000),
    },
    {
      orderId: orderA.id,
      sourceSystem: SourceSystem.PAYMENT,
      eventType: 'payment_failed',
      payload: { reason: 'card_declined', ref: 'pay_failed_ref_101' },
      createdAt: new Date(Date.now() - 2 * 86400 * 1000),
    },
    {
      orderId: orderA.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_cancelled',
      payload: { reason: 'payment_timeout' },
      createdAt: new Date(Date.now() - 2 * 86400 * 1000),
    },
  ]);

  // Scenario B: PAID order with stuck ACTIVE reservation (Escalation candidate)
  const [orderB] = await db.insert(orders).values({
    customerId: customerIdB,
    status: OrderStatus.PAID,
    totalAmount: '499.99',
    createdAt: new Date(Date.now() - 5 * 86400 * 1000),
  }).returning();

  await db.insert(orderItems).values({
    orderId: orderB.id,
    sku: 'SKU-MONITOR-03',
    quantity: 1,
    unitPrice: '499.99',
  });

  await db.insert(payments).values({
    orderId: orderB.id,
    status: PaymentStatus.CAPTURED,
    amount: '499.99',
    gatewayRef: 'pay_cap_ref_202',
  });

  const [resB] = await db.insert(inventoryReservations).values({
    orderId: orderB.id,
    sku: 'SKU-MONITOR-03',
    quantity: 1,
    status: ReservationStatus.ACTIVE,
    reason: 'order_placed',
    createdAt: new Date(Date.now() - 5 * 86400 * 1000),
  }).returning();

  await db.insert(shipments).values({
    orderId: orderB.id,
    carrier: 'FedEx',
    status: ShipmentStatus.PENDING,
    trackingNumber: 'TRK-PENDING-99',
  });

  await db.insert(orderEvents).values([
    {
      orderId: orderB.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_placed',
      payload: { status: 'pending', total: '499.99' },
      createdAt: new Date(Date.now() - 5 * 86400 * 1000),
    },
    {
      orderId: orderB.id,
      sourceSystem: SourceSystem.INVENTORY,
      eventType: 'inventory_reserved',
      payload: { sku: 'SKU-MONITOR-03', qty: 1, reservationId: resB.id },
      createdAt: new Date(Date.now() - 5 * 86400 * 1000),
    },
    {
      orderId: orderB.id,
      sourceSystem: SourceSystem.PAYMENT,
      eventType: 'payment_captured',
      payload: { amount: '499.99', ref: 'pay_cap_ref_202' },
      createdAt: new Date(Date.now() - 4 * 86400 * 1000),
    },
    {
      orderId: orderB.id,
      sourceSystem: SourceSystem.FULFILLMENT,
      eventType: 'shipment_delayed',
      payload: { reason: 'warehouse_backlog' },
      createdAt: new Date(Date.now() - 1 * 86400 * 1000),
    },
  ]);

  // Scenario C: PENDING order (Not actionable yet)
  const [orderC] = await db.insert(orders).values({
    customerId: customerIdC,
    status: OrderStatus.PENDING,
    totalAmount: '89.99',
    createdAt: new Date(Date.now() - 1 * 3600 * 1000),
  }).returning();

  await db.insert(orderItems).values({
    orderId: orderC.id,
    sku: 'SKU-MOUSE-02',
    quantity: 1,
    unitPrice: '89.99',
  });

  await db.insert(payments).values({
    orderId: orderC.id,
    status: PaymentStatus.PENDING,
    amount: '89.99',
    gatewayRef: 'pay_pending_ref_303',
  });

  const [resC] = await db.insert(inventoryReservations).values({
    orderId: orderC.id,
    sku: 'SKU-MOUSE-02',
    quantity: 1,
    status: ReservationStatus.ACTIVE,
    reason: 'order_placed',
    createdAt: new Date(Date.now() - 1 * 3600 * 1000),
  }).returning();

  await db.insert(orderEvents).values([
    {
      orderId: orderC.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_placed',
      payload: { status: 'pending', total: '89.99' },
      createdAt: new Date(Date.now() - 1 * 3600 * 1000),
    },
    {
      orderId: orderC.id,
      sourceSystem: SourceSystem.INVENTORY,
      eventType: 'inventory_reserved',
      payload: { sku: 'SKU-MOUSE-02', qty: 1, reservationId: resC.id },
      createdAt: new Date(Date.now() - 1 * 3600 * 1000),
    },
  ]);

  // Scenario D: EXPIRED order with stuck ACTIVE reservation (Safe for auto-release)
  const [orderD] = await db.insert(orders).values({
    customerId: customerIdD,
    status: OrderStatus.EXPIRED,
    totalAmount: '219.99',
    createdAt: new Date(Date.now() - 7 * 86400 * 1000),
  }).returning();

  await db.insert(orderItems).values({
    orderId: orderD.id,
    sku: 'SKU-HEADSET-04',
    quantity: 1,
    unitPrice: '219.99',
  });

  await db.insert(payments).values({
    orderId: orderD.id,
    status: PaymentStatus.FAILED,
    amount: '219.99',
    gatewayRef: 'pay_expired_ref_404',
  });

  const [resD] = await db.insert(inventoryReservations).values({
    orderId: orderD.id,
    sku: 'SKU-HEADSET-04',
    quantity: 1,
    status: ReservationStatus.ACTIVE,
    reason: 'checkout_reservation',
    createdAt: new Date(Date.now() - 7 * 86400 * 1000),
  }).returning();

  await db.insert(orderEvents).values([
    {
      orderId: orderD.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_placed',
      payload: { status: 'pending', total: '219.99' },
      createdAt: new Date(Date.now() - 7 * 86400 * 1000),
    },
    {
      orderId: orderD.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_expired',
      payload: { reason: 'checkout_session_timeout' },
      createdAt: new Date(Date.now() - 6 * 86400 * 1000),
    },
  ]);

  // Scenario E: SHIPPED order (Healthy Flow)
  const [orderE] = await db.insert(orders).values({
    customerId: customerIdE,
    status: OrderStatus.SHIPPED,
    totalAmount: '239.98',
    createdAt: new Date(Date.now() - 4 * 86400 * 1000),
  }).returning();

  await db.insert(orderItems).values([
    { orderId: orderE.id, sku: 'SKU-KEYBOARD-01', quantity: 1, unitPrice: '149.99' },
    { orderId: orderE.id, sku: 'SKU-MOUSE-02', quantity: 1, unitPrice: '89.99' },
  ]);

  await db.insert(payments).values({
    orderId: orderE.id,
    status: PaymentStatus.CAPTURED,
    amount: '239.98',
    gatewayRef: 'pay_success_ref_505',
  });

  const [resE] = await db.insert(inventoryReservations).values({
    orderId: orderE.id,
    sku: 'SKU-KEYBOARD-01',
    quantity: 1,
    status: ReservationStatus.FULFILLED,
    reason: 'fulfilled_shipment',
    createdAt: new Date(Date.now() - 4 * 86400 * 1000),
  }).returning();

  await db.insert(shipments).values({
    orderId: orderE.id,
    carrier: 'UPS',
    status: ShipmentStatus.DELIVERED,
    trackingNumber: '1Z9999999999999999',
  });

  await db.insert(orderEvents).values([
    {
      orderId: orderE.id,
      sourceSystem: SourceSystem.ORDER,
      eventType: 'order_placed',
      payload: { status: 'pending', total: '239.98' },
      createdAt: new Date(Date.now() - 4 * 86400 * 1000),
    },
    {
      orderId: orderE.id,
      sourceSystem: SourceSystem.PAYMENT,
      eventType: 'payment_captured',
      payload: { amount: '239.98', ref: 'pay_success_ref_505' },
      createdAt: new Date(Date.now() - 4 * 86400 * 1000),
    },
    {
      orderId: orderE.id,
      sourceSystem: SourceSystem.FULFILLMENT,
      eventType: 'package_delivered',
      payload: { carrier: 'UPS', trackingNumber: '1Z9999999999999999' },
      createdAt: new Date(Date.now() - 2 * 86400 * 1000),
    },
  ]);

  logger.info('Database seeding completed successfully!');
  logger.info(`Summary of seeded orders:`);
  logger.info(`- Order A (Stuck Cancelled - Auto Release): ${orderA.id} (Reservation: ${resA.id})`);
  logger.info(`- Order B (Stuck Paid - Escalation): ${orderB.id} (Reservation: ${resB.id})`);
  logger.info(`- Order C (Pending Order): ${orderC.id} (Reservation: ${resC.id})`);
  logger.info(`- Order D (Expired Order - Auto Release): ${orderD.id} (Reservation: ${resD.id})`);
  logger.info(`- Order E (Shipped & Delivered): ${orderE.id} (Reservation: ${resE.id})`);
}
