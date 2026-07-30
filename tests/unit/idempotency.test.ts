import { describe, it, expect } from 'vitest';
import { evaluateReservationIdempotency } from '../../src/lib/idempotency';
import { ReservationStatus } from '../../src/types/domain';

describe('evaluateReservationIdempotency', () => {
  it('should flag ACTIVE reservation as neither released nor escalated', () => {
    const check = evaluateReservationIdempotency(ReservationStatus.ACTIVE);
    expect(check.isAlreadyReleased).toBe(false);
    expect(check.isAlreadyEscalated).toBe(false);
    expect(check.currentStatus).toBe(ReservationStatus.ACTIVE);
  });

  it('should flag RELEASED reservation as already released', () => {
    const check = evaluateReservationIdempotency(ReservationStatus.RELEASED);
    expect(check.isAlreadyReleased).toBe(true);
    expect(check.isAlreadyEscalated).toBe(false);
  });

  it('should flag ESCALATED reservation as already escalated', () => {
    const check = evaluateReservationIdempotency(ReservationStatus.ESCALATED);
    expect(check.isAlreadyReleased).toBe(false);
    expect(check.isAlreadyEscalated).toBe(true);
  });
});
