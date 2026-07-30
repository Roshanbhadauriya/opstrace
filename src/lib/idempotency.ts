import { ReservationStatus } from '../types/domain';

export interface ReservationStateCheck {
  isAlreadyReleased: boolean;
  isAlreadyEscalated: boolean;
  currentStatus: ReservationStatus;
}

export function evaluateReservationIdempotency(status: ReservationStatus): ReservationStateCheck {
  return {
    isAlreadyReleased: status === ReservationStatus.RELEASED,
    isAlreadyEscalated: status === ReservationStatus.ESCALATED,
    currentStatus: status,
  };
}
