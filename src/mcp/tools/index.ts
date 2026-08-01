import { searchOrdersTool } from './searchOrders';
import { getOrderTimelineTool } from './getOrderTimeline';
import { getPaymentStatusTool } from './getPaymentStatus';
import { getInventoryStatusTool } from './getInventoryStatus';
import { getFulfillmentStatusTool } from './getFulfillmentStatus';
import { releaseStaleReservationTool } from './releaseStaleReservation';
import { listAllInventoryTool } from './listAllInventory';
import { getOperationsSummaryTool } from './getOperationsSummary';
import { listEscalationsTool } from './listEscalations';

export const allTools = [
  searchOrdersTool,
  getOrderTimelineTool,
  getPaymentStatusTool,
  getInventoryStatusTool,
  getFulfillmentStatusTool,
  releaseStaleReservationTool,
  listAllInventoryTool,
  getOperationsSummaryTool,
  listEscalationsTool,
];
