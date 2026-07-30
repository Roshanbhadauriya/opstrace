import path from 'path';
import dotenv from 'dotenv';

// Load .env from the project root (2 levels up from src/stdio.ts)
dotenv.config({ path: path.resolve(import.meta.dirname, '..', '.env') });

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createMcpServer } from './mcp/server';
import { logger } from './lib/logger';

async function main() {
  const server = createMcpServer();
  const transport = new StdioServerTransport();

  await server.connect(transport);
  logger.info('opstrace-mcp running on stdio transport (Claude Desktop mode)');
}

main().catch((err) => {
  console.error('Fatal error starting stdio server:', err);
  process.exit(1);
});
