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
