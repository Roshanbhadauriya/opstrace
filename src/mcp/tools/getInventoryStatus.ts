import { getInventoryBySku, getReservationsByOrderId } from '../../services/inventoryService';
import { getInventoryStatusSchema } from '../schemas/toolInputs';
import { ValidationError } from '../../lib/errors';

export const getInventoryStatusTool = {
  name: 'get_inventory_status',
  description: 'Query available/reserved stock for a SKU or fetch all active/released/escalated inventory reservations for an order.',
  schema: getInventoryStatusSchema.shape,
  handler: async (args: unknown) => {
    const validated = getInventoryStatusSchema.parse(args);

    if (!validated.sku && !validated.orderId) {
      throw new ValidationError('Either sku or orderId must be provided to query inventory status.');
    }

    const response: Record<string, unknown> = {};

    if (validated.sku) {
      response.stock = await getInventoryBySku(validated.sku);
    }
    if (validated.orderId) {
      response.reservations = await getReservationsByOrderId(validated.orderId);
    }

    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  },
};
