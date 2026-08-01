import { getEscalations } from '../../services/escalationService';
import { listEscalationsSchema } from '../schemas/toolInputs';

export const listEscalationsTool = {
  name: 'list_escalations',
  description: 'Retrieve human-review escalation tickets created when paid orders encounter stuck reservations. Supports filtering by status and pagination.',
  schema: listEscalationsSchema.shape,
  handler: async (args: unknown) => {
    const validated = listEscalationsSchema.parse(args || {});
    const tickets = await getEscalations(validated);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ count: tickets.length, escalations: tickets }, null, 2),
        },
      ],
    };
  },
};
