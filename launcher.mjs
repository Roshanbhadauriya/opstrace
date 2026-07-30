#!/usr/bin/env node

// Launcher for stdio MCP transport.
// Intercepts and suppresses tsx's auto-dotenv stdout messages
// so only valid JSON-RPC flows through stdout.

const originalWrite = process.stdout.write.bind(process.stdout);
process.stdout.write = function (chunk, encodingOrCb, cb) {
  const str = typeof chunk === 'string' ? chunk : chunk.toString();
  // Suppress tsx dotenv injection messages and npm notice lines
  if (str.includes('◇') || str.includes('injected env') || str.includes('npm notice')) {
    // Redirect to stderr so it's still visible for debugging
    process.stderr.write(chunk, typeof encodingOrCb === 'function' ? undefined : encodingOrCb);
    return true;
  }
  return originalWrite(chunk, encodingOrCb, cb);
};

// Now register tsx and import the stdio entry point
import('tsx/esm').then(() => import('./src/stdio.ts'));
