import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { escalations } from '../db/schema/escalations';
import { EscalationStatus, SourceSystem } from '../types/domain';
import { logOrderEvent } from '../lib/eventLogger';

export interface CreateEscalationParams {
  orderId: string;
  reservationId: string;
  reason: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createEscalation(params: CreateEscalationParams, tx?: any) {
  const client = tx || db;

  const [esc] = await client
    .insert(escalations)
    .values({
      orderId: params.orderId,
      reservationId: params.reservationId,
      reason: params.reason,
      status: EscalationStatus.PENDING_REVIEW,
    })
    .returning();

  await logOrderEvent(
    {
      orderId: params.orderId,
      sourceSystem: SourceSystem.ESCALATION,
      eventType: 'order_escalated_to_human',
      payload: {
        escalationId: esc.id,
        reservationId: params.reservationId,
        reason: params.reason,
      },
    },
    client
  );

  return esc;
}

export interface GetEscalationsParams {
  status?: EscalationStatus;
  limit?: number;
  offset?: number;
}

export async function getEscalations(params: GetEscalationsParams = {}) {
  const limit = Math.min(Math.max(params.limit || 10, 1), 50);
  const offset = Math.max(params.offset || 0, 0);

  const query = db
    .select()
    .from(escalations)
    .where(params.status ? eq(escalations.status, params.status) : undefined)
    .limit(limit)
    .offset(offset);

  return await query;
}
