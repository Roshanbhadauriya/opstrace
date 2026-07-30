import { searchOrders } from '../../services/orderService';
import { searchOrdersSchema } from '../schemas/toolInputs';

export const searchOrdersTool = {
  name: 'search_orders',
  description: 'Search for customer orders by customer_id, order_id, status, or limit. Use this to identify candidate stuck orders.',
  schema: searchOrdersSchema.shape,
  handler: async (args: unknown) => {
    const validated = searchOrdersSchema.parse(args);
    const results = await searchOrders(validated);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ count: results.length, orders: results }, null, 2),
        },
      ],
    };
  },
};
