import { getPaymentByOrderId } from '../../services/paymentService';
import { getPaymentStatusSchema } from '../schemas/toolInputs';

export const getPaymentStatusTool = {
  name: 'get_payment_status',
  description: 'Query payment gateway status, amounts, and transaction references for a specific order.',
  schema: getPaymentStatusSchema.shape,
  handler: async (args: unknown) => {
    const validated = getPaymentStatusSchema.parse(args);
    const payment = await getPaymentByOrderId(validated.orderId);
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(payment, null, 2),
        },
      ],
    };
  },
};
