import { getOperationsSummary } from '../../services/orderService';
import { getOperationsSummarySchema } from '../schemas/toolInputs';

export const getOperationsSummaryTool = {
  name: 'get_operations_summary',
  description: 'Retrieve executive dashboard metrics including total order count by status, gross revenue, stuck orders requiring diagnosis, and escalation counts.',
  schema: getOperationsSummarySchema.shape,
  handler: async () => {
    const summary = await getOperationsSummary();
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(summary, null, 2),
        },
      ],
    };
  },
};
