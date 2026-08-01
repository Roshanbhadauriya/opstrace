import { describe, it, expect } from 'vitest';
import {
  releaseStaleReservationSchema,
  searchOrdersSchema,
  listAllInventorySchema,
  getOperationsSummarySchema,
  listEscalationsSchema,
} from '../../src/mcp/schemas/toolInputs';

describe('Zod Tool Input Schemas', () => {
  describe('releaseStaleReservationSchema', () => {
    it('should validate valid payload with confirm: true', () => {
      const valid = {
        reservationId: 'a1b2c3d4-0000-4000-8000-000000000001',
        confirm: true,
      };
      const result = releaseStaleReservationSchema.parse(valid);
      expect(result.confirm).toBe(true);
      expect(result.reservationId).toBe('a1b2c3d4-0000-4000-8000-000000000001');
    });

    it('should throw error when confirm is false or missing', () => {
      const invalid = {
        reservationId: 'a1b2c3d4-0000-4000-8000-000000000001',
        confirm: false,
      };
      expect(() => releaseStaleReservationSchema.parse(invalid)).toThrow();
    });

    it('should throw error on non-UUID reservationId', () => {
      const invalid = {
        reservationId: 'not-a-uuid',
        confirm: true,
      };
      expect(() => releaseStaleReservationSchema.parse(invalid)).toThrow();
    });
  });

  describe('searchOrdersSchema', () => {
    it('should set default limit to 10 if omitted', () => {
      const parsed = searchOrdersSchema.parse({});
      expect(parsed.limit).toBe(10);
    });

    it('should cap max limit to 50', () => {
      expect(() => searchOrdersSchema.parse({ limit: 100 })).toThrow();
    });
  });

  describe('listAllInventorySchema', () => {
    it('should supply default limit (20) and offset (0)', () => {
      const parsed = listAllInventorySchema.parse({});
      expect(parsed.limit).toBe(20);
      expect(parsed.offset).toBe(0);
    });

    it('should reject limit > 100 or offset < 0', () => {
      expect(() => listAllInventorySchema.parse({ limit: 150 })).toThrow();
      expect(() => listAllInventorySchema.parse({ offset: -5 })).toThrow();
    });
  });

  describe('getOperationsSummarySchema', () => {
    it('should parse empty parameters cleanly', () => {
      const parsed = getOperationsSummarySchema.parse({});
      expect(parsed).toEqual({});
    });
  });

  describe('listEscalationsSchema', () => {
    it('should supply default limit (10) and offset (0)', () => {
      const parsed = listEscalationsSchema.parse({});
      expect(parsed.limit).toBe(10);
      expect(parsed.offset).toBe(0);
    });

    it('should accept valid EscalationStatus filter', () => {
      const parsed = listEscalationsSchema.parse({ status: 'pending_review' });
      expect(parsed.status).toBe('pending_review');
    });
  });
});
