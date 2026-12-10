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
]);
const IP_HEADERS = new Set(['x-real-ip', 'x-forwarded-for']);

/**
 * Replaces values of known sensitive headers with a fixed marker.
 * Header names are compared without surrounding whitespace and case.
 * IP headers are shown only when the configured log level is trace.
 *
 * @param {object} [headers] Request headers.
 * @returns {object} A copy with sensitive values redacted.
 */
function redactHeaders(headers = {}) {
  const isTrace = serverConfig.logLevel === 'trace';

  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => {
      const normalizedName = name.trim().toLowerCase();
      const isSensitive = SENSITIVE_HEADERS.has(normalizedName);
      const isHiddenIp = !isTrace && IP_HEADERS.has(normalizedName);

      return [name, isSensitive || isHiddenIp ? '[REDACTED]' : value];
    }),
  );
}

/**
 * Creates middleware that logs HTTP requests as soon as they reach it.
 * When LOG_REQUEST_HEADERS is true, known sensitive headers are redacted;
 * IP headers are shown only when LOG_LEVEL is trace.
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
      logger.log(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: serverConfig.logLevel,
          method: req.method,
          path: req.path,
          ...(logHeaders ? { headers: redactHeaders(req.headers) } : {}),
        }),
      );
    } catch {
      // A logging failure must not affect request processing.
    }
    next();
  };
}

module.exports = { createRequestLogger };
