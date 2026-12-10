const { serverConfig } = require('./config');

const SENSITIVE_HEADERS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-csrf-token',
  'x-xsrf-token',
  'x-api-key',
  'api-key',
  'azure_client_secret',
  'x-real-ip',
  'x-forwarded-for',
]);

/**
 * Replaces values of known sensitive headers with a fixed marker.
 * Header names are compared without surrounding whitespace and case.
 *
 * @param {object} [headers] Request headers.
 * @returns {object} A copy with sensitive values redacted.
 */
function redactHeaders(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name,
      SENSITIVE_HEADERS.has(name.trim().toLowerCase()) ? '[REDACTED]' : value,
    ]),
  );
}

/**
 * Creates middleware that logs HTTP requests as soon as they reach it.
 * When LOG_REQUEST_HEADERS is true, known sensitive headers are redacted.
 * Bodies and query strings are not logged. The path includes path parameters.
 *
 * @param {object} [options] Logger configuration.
 * @param {{log: Function}} [options.logger=console] Destination for structured entries.
 * @returns {import('express').RequestHandler} Express middleware.
 */
function createRequestLogger({ logger = console } = {}) {
  const logHeaders = serverConfig.logRequestHeaders;
  return (req, _res, next) => {
    try {
      logger.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
      if (logHeaders) logger.log('Headers:', redactHeaders(req.headers));
    } catch {
      // A logging failure must not affect request processing.
    }
    next();
  };
}

module.exports = { createRequestLogger };
