import express, { Request, Response } from 'express';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { createMcpServer } from './mcp/server';
import { env } from './config/env';
import { logger } from './lib/logger';

const app: express.Express = express();

// CORS Middleware for Remote MCP Connectors (Claude.ai / Web Clients)
app.use((req: Request, res: Response, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id, x-mcp-version, *');
  res.header('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

app.use(express.json());

// Map active SSE session transports
const sseTransports = new Map<string, { transport: SSEServerTransport; server: ReturnType<typeof createMcpServer> }>();

// Root endpoint metadata
app.get('/', (_req: Request, res: Response) => {
  res.json({
    service: 'opstrace-mcp',
    status: 'ok',
    sseEndpoint: '/sse',
    healthEndpoint: '/health',
  });
});

// OAuth discovery fallback (informs web clients that auth is disabled)
app.get('/.well-known/oauth-authorization-server', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'No OAuth required for this MCP server' });
});

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'opstrace-mcp',
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
  });
});

// MCP SSE endpoint for initial connection
app.get('/sse', async (_req: Request, res: Response) => {
  logger.info('New SSE connection initiated');
  const transport = new SSEServerTransport('/message', res);
  const sessionId = transport.sessionId;

  // Create a separate McpServer instance per SSE session
  const server = createMcpServer();
  sseTransports.set(sessionId, { transport, server });

  transport.onclose = () => {
    logger.info(`SSE connection closed for session ${sessionId}`);
    sseTransports.delete(sessionId);
    server.close().catch((err) => logger.error(`Error closing server instance for session ${sessionId}`, err));
  };

  await server.connect(transport);
});

// MCP Message endpoint for handling tool calls / JSON-RPC requests over SSE transport
app.post('/message', async (req: Request, res: Response) => {
  const sessionId = req.query.sessionId as string;
  const session = sseTransports.get(sessionId);

  if (!session) {
    logger.warn(`No active SSE session found for sessionId: ${sessionId}`);
    res.status(404).json({ error: 'Session not found or expired' });
    return;
  }

  await session.transport.handlePostMessage(req, res);
});

// Export app for integration testing
export { app };

if (process.env.NODE_ENV !== 'test') {
  app.listen(env.PORT, () => {
    logger.info(`opstrace-mcp server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    logger.info(`Health check available at http://localhost:${env.PORT}/health`);
    logger.info(`MCP SSE transport endpoint at http://localhost:${env.PORT}/sse`);
  });
}
