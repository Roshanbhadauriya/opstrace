import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { allTools } from './tools';
import { logger } from '../lib/logger';

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'opstrace-mcp',
    version: '1.0.0',
  });

  for (const tool of allTools) {
    server.tool(tool.name, tool.description, tool.schema, tool.handler);
    logger.info(`Registered MCP tool: ${tool.name}`);
  }

  return server;
}
