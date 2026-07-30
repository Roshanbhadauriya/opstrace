export enum OrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  PACKED = 'packed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
  REFUNDED = 'refunded',
}

export enum PaymentStatus {
  PENDING = 'pending',
  AUTHORIZED = 'authorized',
  CAPTURED = 'captured',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

export enum ReservationStatus {
  ACTIVE = 'active',
  RELEASED = 'released',
  ESCALATED = 'escalated',
}

export enum ShipmentStatus {
  PENDING = 'pending',
  PACKED = 'packed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  EXCEPTION = 'exception',
}

export enum SourceSystem {
  ORDER = 'order',
  PAYMENT = 'payment',
  INVENTORY = 'inventory',
  FULFILLMENT = 'fulfillment',
  ESCALATION = 'escalation',
}

export enum EscalationStatus {
  PENDING_REVIEW = 'pending_review',
  RESOLVED = 'resolved',
}

export type ReleaseOutcome = 'released' | 'escalated' | 'rejected';

export interface ReleaseResult {
  outcome: ReleaseOutcome;
  reservationId: string;
  orderId: string;
  message: string;
  escalationId?: string;
  previousStatus?: string;
  newStatus?: string;
}
