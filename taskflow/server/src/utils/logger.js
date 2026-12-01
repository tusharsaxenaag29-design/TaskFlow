const isProduction = process.env.NODE_ENV === 'production';

function formatLog(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  // Safe meta: never log bodies, headers, auth tokens, or prompts
  const cleanMeta = {};
  if (meta.method) cleanMeta.method = meta.method;
  if (meta.path) cleanMeta.path = meta.path;
  if (meta.status !== undefined) cleanMeta.status = meta.status;
  if (meta.duration !== undefined) cleanMeta.duration = `${meta.duration}ms`;
  if (meta.error && !isProduction) cleanMeta.error = meta.error;

  if (isProduction) {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...cleanMeta
    });
  }

  const metaStr = Object.keys(cleanMeta).length > 0 ? ` ${JSON.stringify(cleanMeta)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
}

export const logger = {
  info: (message, meta) => {
    console.log(formatLog('info', message, meta));
  },
  warn: (message, meta) => {
    console.warn(formatLog('warn', message, meta));
  },
  error: (message, meta) => {
    console.error(formatLog('error', message, meta));
  },
  // Express request logging middleware: method, path, status, duration only
  requestLogger: () => (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const status = res.statusCode;
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      logger[level](`${req.method} ${req.originalUrl || req.url}`, {
        method: req.method,
        path: req.originalUrl || req.url,
        status,
        duration
      });
    });
    next();
  }
};
