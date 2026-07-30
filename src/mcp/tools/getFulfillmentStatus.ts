import { getShipmentByOrderId } from '../../services/fulfillmentService';
import { getFulfillmentStatusSchema } from '../schemas/toolInputs';

export const getFulfillmentStatusTool = {
  name: 'get_fulfillment_status',
  description: 'Query shipment, carrier, tracking number, and delivery exception status for a specific order.',
  schema: getFulfillmentStatusSchema.shape,
  handler: async (args: unknown) => {
    const validated = getFulfillmentStatusSchema.parse(args);
    const shipment = await getShipmentByOrderId(validated.orderId);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(shipment, null, 2),
        },
      ],
    };
  },
};
