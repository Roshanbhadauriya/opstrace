import { processStaleReservationRelease } from '../../services/inventoryService';
import { releaseStaleReservationSchema } from '../schemas/toolInputs';

export const releaseStaleReservationTool = {
  name: 'release_stale_reservation',
  description: 'Guarded write action to resolve a stale inventory reservation. Automatically releases stock for cancelled/expired orders, escalates paid orders to a human review queue, or rejects pending orders.',
  schema: releaseStaleReservationSchema.shape,
  handler: async (args: unknown) => {
    const validated = releaseStaleReservationSchema.parse(args);
    const result = await processStaleReservationRelease(validated.reservationId, validated.confirm);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  },
};
