// All logger output goes to stderr to keep stdout clean for stdio MCP transport
export const logger = {
  info: (message: string, ...meta: unknown[]) => {
    process.stderr.write(`[INFO] ${new Date().toISOString()} - ${message}${meta.length ? ' ' + meta.map(m => JSON.stringify(m)).join(' ') : ''}\n`);
  },
  warn: (message: string, ...meta: unknown[]) => {
    process.stderr.write(`[WARN] ${new Date().toISOString()} - ${message}${meta.length ? ' ' + meta.map(m => JSON.stringify(m)).join(' ') : ''}\n`);
  },
  error: (message: string, ...meta: unknown[]) => {
    process.stderr.write(`[ERROR] ${new Date().toISOString()} - ${message}${meta.length ? ' ' + meta.map(m => JSON.stringify(m)).join(' ') : ''}\n`);
  },
  debug: (message: string, ...meta: unknown[]) => {
    if (process.env.NODE_ENV !== 'production') {
      process.stderr.write(`[DEBUG] ${new Date().toISOString()} - ${message}${meta.length ? ' ' + meta.map(m => JSON.stringify(m)).join(' ') : ''}\n`);
    }
  },
};
