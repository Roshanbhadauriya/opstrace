import { searchOrdersTool } from './searchOrders';
import { getOrderTimelineTool } from './getOrderTimeline';
import { getPaymentStatusTool } from './getPaymentStatus';
import { getInventoryStatusTool } from './getInventoryStatus';
import { getFulfillmentStatusTool } from './getFulfillmentStatus';
import { releaseStaleReservationTool } from './releaseStaleReservation';

export const allTools = [
  searchOrdersTool,
  getOrderTimelineTool,
  getPaymentStatusTool,
  getInventoryStatusTool,
  getFulfillmentStatusTool,
  releaseStaleReservationTool,
];
