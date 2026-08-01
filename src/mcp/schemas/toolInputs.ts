import { z } from 'zod';
import { OrderStatus, EscalationStatus } from '../../types/domain';

export const searchOrdersSchema = z.object({
  customerId: z.string().uuid().optional().describe('UUID of the customer to search orders for'),
  orderId: z.string().uuid().optional().describe('UUID of a specific order'),
  status: z.nativeEnum(OrderStatus).optional().describe('Filter by order status (e.g. pending, paid, cancelled)'),
  limit: z.number().int().min(1).max(50).default(10).optional().describe('Maximum number of orders to return (max 50)'),
});

export const getOrderTimelineSchema = z.object({
  orderId: z.string().uuid().describe('UUID of the order to synthesize a merged chronological audit timeline for'),
});

export const getPaymentStatusSchema = z.object({
  orderId: z.string().uuid().describe('UUID of the order to query payment gateway status for'),
});

export const getInventoryStatusSchema = z.object({
  sku: z.string().optional().describe('Stock keeping unit (SKU) to check stock level and reservations for'),
  orderId: z.string().uuid().optional().describe('UUID of order to fetch inventory reservations for'),
});

export const listAllInventorySchema = z.object({
  limit: z.number().int().min(1).max(100).default(20).optional().describe('Maximum number of inventory items to return (max 100)'),
  offset: z.number().int().min(0).default(0).optional().describe('Number of inventory items to skip for pagination'),
});

export const getOperationsSummarySchema = z.object({});

export const listEscalationsSchema = z.object({
  status: z.nativeEnum(EscalationStatus).optional().describe('Filter human review escalations by status (e.g. pending_review, resolved, dismissed)'),
  limit: z.number().int().min(1).max(50).default(10).optional().describe('Maximum number of escalation tickets to return (max 50)'),
  offset: z.number().int().min(0).default(0).optional().describe('Number of escalation tickets to skip for pagination'),
});

export const getFulfillmentStatusSchema = z.object({
  orderId: z.string().uuid().describe('UUID of the order to check shipment and carrier status for'),
});

export const releaseStaleReservationSchema = z.object({
  reservationId: z.string().uuid().describe('UUID of the inventory reservation to process'),
  confirm: z.boolean().refine((val) => val === true, {
    message: 'Explicit confirm: true is required to execute a guarded write action',
  }).describe('Explicit confirmation flag to execute guarded release/escalation'),
});
