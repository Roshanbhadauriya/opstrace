import { getMergedTimelineForOrder } from '../../services/timelineService';
import { getOrderTimelineSchema } from '../schemas/toolInputs';

export const getOrderTimelineTool = {
  name: 'get_order_timeline',
  description: 'Retrieve a complete, merged chronological audit log of all events across orders, payments, inventory, fulfillment, and escalations for diagnosis.',
  schema: getOrderTimelineSchema.shape,
  handler: async (args: unknown) => {
    const validated = getOrderTimelineSchema.parse(args);
    const timeline = await getMergedTimelineForOrder(validated.orderId);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(timeline, null, 2),
        },
      ],
    };
  },
};
