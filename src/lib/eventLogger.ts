import { db } from '../db/client';
import { orderEvents } from '../db/schema/events';
import { SourceSystem } from '../types/domain';
import { logger } from './logger';

export interface LogEventParams {
  orderId: string;
  sourceSystem: SourceSystem;
  eventType: string;
  payload?: Record<string, unknown>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function logOrderEvent(params: LogEventParams, tx?: any) {
  const client = tx || db;
  try {
    const [inserted] = await client
      .insert(orderEvents)
      .values({
        orderId: params.orderId,
        sourceSystem: params.sourceSystem,
        eventType: params.eventType,
        payload: params.payload || {},
      })
      .returning();

    logger.info(`[EventLogged] order=${params.orderId} system=${params.sourceSystem} event=${params.eventType}`);
    return inserted;
  } catch (error) {
    logger.error(`Failed to log order event for order ${params.orderId}`, error);
    throw error;
  }
}
