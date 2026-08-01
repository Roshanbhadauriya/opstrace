import { getAllInventoryItems } from '../../services/inventoryService';
import { listAllInventorySchema } from '../schemas/toolInputs';

export const listAllInventoryTool = {
  name: 'list_all_inventory',
  description: 'Retrieve full catalog inventory details including available stock levels, reserved quantities, and low stock warnings. Supports paginated queries.',
  schema: listAllInventorySchema.shape,
  handler: async (args: unknown) => {
    const validated = listAllInventorySchema.parse(args || {});
    const items = await getAllInventoryItems(validated);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ count: items.length, catalog: items }, null, 2),
        },
      ],
    };
  },
};
