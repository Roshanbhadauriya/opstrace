import { describe, it, expect } from 'vitest';
import { allTools } from '../../src/mcp/tools';

describe('MCP Server Tool Definitions Integration', () => {
  it('should expose all 6 specified tools with correct schemas', () => {
    const toolNames = allTools.map((t) => t.name);
    expect(toolNames).toContain('search_orders');
    expect(toolNames).toContain('get_order_timeline');
    expect(toolNames).toContain('get_payment_status');
    expect(toolNames).toContain('get_inventory_status');
    expect(toolNames).toContain('get_fulfillment_status');
    expect(toolNames).toContain('release_stale_reservation');
    expect(allTools.length).toBe(6);
  });

  it('release_stale_reservation tool should have confirm in input schema', () => {
    const releaseTool = allTools.find((t) => t.name === 'release_stale_reservation');
    expect(releaseTool).toBeDefined();
    expect(releaseTool?.schema).toHaveProperty('reservationId');
    expect(releaseTool?.schema).toHaveProperty('confirm');
  });
});
