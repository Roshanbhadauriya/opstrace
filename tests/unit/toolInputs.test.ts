import { describe, it, expect } from 'vitest';
import { releaseStaleReservationSchema, searchOrdersSchema } from '../../src/mcp/schemas/toolInputs';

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

    it('should throw error when confirm is false', () => {
      const invalid = {
        reservationId: 'a1b2c3d4-0000-4000-8000-000000000001',
        confirm: false,
      };
      expect(() => releaseStaleReservationSchema.parse(invalid)).toThrow();
    });
  });

  describe('searchOrdersSchema', () => {
    it('should set default limit to 10 if omitted', () => {
      const parsed = searchOrdersSchema.parse({});
      expect(parsed.limit).toBe(10);
    });
  });
});
