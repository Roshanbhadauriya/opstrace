import { describe, it, expect } from 'vitest';
import { allTools } from '../../src/mcp/tools';

describe('MCP Server Tool Definitions Integration', () => {
  it('should expose all 9 specified operational tools with correct schemas', () => {
    const toolNames = allTools.map((t) => t.name);
    expect(toolNames).toContain('search_orders');
    expect(toolNames).toContain('get_order_timeline');
    expect(toolNames).toContain('get_payment_status');
    expect(toolNames).toContain('get_inventory_status');
    expect(toolNames).toContain('get_fulfillment_status');
    expect(toolNames).toContain('release_stale_reservation');
    expect(toolNames).toContain('list_all_inventory');
    expect(toolNames).toContain('get_operations_summary');
    expect(toolNames).toContain('list_escalations');
    expect(allTools.length).toBe(9);
  });

  it('release_stale_reservation tool should have confirm in input schema', () => {
    const releaseTool = allTools.find((t) => t.name === 'release_stale_reservation');
    expect(releaseTool).toBeDefined();
    expect(releaseTool?.schema).toHaveProperty('reservationId');
    expect(releaseTool?.schema).toHaveProperty('confirm');
  });

  it('list_all_inventory tool should have pagination parameters in schema', () => {
    const inventoryTool = allTools.find((t) => t.name === 'list_all_inventory');
    expect(inventoryTool).toBeDefined();
    expect(inventoryTool?.schema).toHaveProperty('limit');
    expect(inventoryTool?.schema).toHaveProperty('offset');
  });
});
