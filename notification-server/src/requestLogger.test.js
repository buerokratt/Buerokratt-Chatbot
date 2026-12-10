const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const express = require('express');

const { serverConfig } = require('./config');
const { createRequestLogger } = require('./requestLogger');

function runRequest(req, logger = { log: vi.fn() }) {
  const res = new EventEmitter();
  res.statusCode = 201;
  const next = vi.fn();
  createRequestLogger({ logger })(req, res, next);
  return { logger, next };
}

function expectSensitiveKeyExcluded(key) {
  const req = {
    method: 'POST',
    path: '/safe',
    headers: { [key]: 'header-secret' },
    body: { [key]: 'body-secret', nested: { [key]: 'nested-secret' } },
    originalUrl: '/path-secret?token=query-secret',
    params: { channelId: 'channel-secret' },
  };
  const { logger } = runRequest(req);
  const output = JSON.stringify(logger.log.mock.calls);
  for (const secret of [
    key,
    'header-secret',
    'body-secret',
    'nested-secret',
    'path-secret',
    'query-secret',
    'channel-secret',
  ]) {
    expect(output).not.toContain(secret);
  }
}

describe('request logger', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('immediately logs the actual request path, including for an unknown route', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'false');
    const logger = { log: vi.fn() };
    const next = vi.fn();
    createRequestLogger({ logger })({ method: 'GET', path: '/test' }, {}, next);
    expect(logger.log).toHaveBeenCalledWith(expect.stringMatching(/^\[.+\] GET \/test$/));
    expect(next).toHaveBeenCalledOnce();
  });

  it('uses the header logging setting from server configuration', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'false');
    const configSpy = vi.spyOn(serverConfig, 'logRequestHeaders', 'get').mockReturnValue(true);
    try {
      const { logger } = runRequest({ method: 'GET', headers: { authorization: 'secret' } });
      expect(logger.log.mock.calls[1][1].authorization).toBe('[REDACTED]');
    } finally {
      configSpy.mockRestore();
    }
  });

  it('logs headers when enabled and redacts sensitive values', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const req = {
      method: 'POST',
      path: '/safe',
      headers: { authorization: 'Bearer secret', cookie: 'session=secret', 'content-type': 'application/json' },
      body: { message: 'body-secret' },
    };
    const { logger } = runRequest(req);
    expect(logger.log.mock.calls[1][1]).toEqual({
      authorization: '[REDACTED]',
      cookie: '[REDACTED]',
      'content-type': 'application/json',
    });
    expect(JSON.stringify(logger.log.mock.calls)).not.toContain('secret');
  });

  it('redacts sensitive header names with whitespace and mixed casing', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const { logger } = runRequest({
      method: 'GET',
      headers: { ' Authorization ': 'secret-a', '\tCOOKIE\t': 'secret-b', ' azure_client_secret ': 'secret-c' },
    });
    expect(logger.log.mock.calls[1][1]).toEqual({
      ' Authorization ': '[REDACTED]',
      '\tCOOKIE\t': '[REDACTED]',
      ' azure_client_secret ': '[REDACTED]',
    });
  });

  it('redacts the X-Real-IP header', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const { logger } = runRequest({ method: 'GET', headers: { 'x-real-ip': '192.0.2.1' } });
    expect(logger.log.mock.calls[1][1]['x-real-ip']).toBe('[REDACTED]');
  });

  it('redacts the X-Forwarded-For header', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const { logger } = runRequest({ method: 'GET', headers: { 'x-forwarded-for': '192.0.2.1, 192.0.2.2' } });
    expect(logger.log.mock.calls[1][1]['x-forwarded-for']).toBe('[REDACTED]');
  });

  it('redacts IP headers with mixed case and surrounding whitespace', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const headers = { ' X-Real-IP ': '192.0.2.1', '\tX-Forwarded-For\t': '192.0.2.2' };
    const { logger } = runRequest({ method: 'GET', headers });
    expect(logger.log.mock.calls[1][1]).toEqual({
      ' X-Real-IP ': '[REDACTED]',
      '\tX-Forwarded-For\t': '[REDACTED]',
    });
  });

  it('redacts each sensitive header in the architect example', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const headers = Object.fromEntries(
      [
        'authorization',
        'proxy-authorization',
        'cookie',
        'set-cookie',
        'x-csrf-token',
        'x-xsrf-token',
        'x-api-key',
        'api-key',
      ].map((name) => [name, 'secret']),
    );
    const { logger } = runRequest({ method: 'GET', headers });
    expect(Object.values(logger.log.mock.calls[1][1])).toEqual(Array(8).fill('[REDACTED]'));
  });

  it('does not log headers when the environment value is not true', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'false');
    const { logger } = runRequest({ method: 'GET', headers: { 'content-type': 'application/json' } });
    expect(logger.log).toHaveBeenCalledOnce();
  });

  it('handles missing headers when header logging is enabled', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'true');
    const { logger } = runRequest({ method: 'GET' });
    expect(logger.log.mock.calls[1][1]).toEqual({});
  });

  it('logs safe metadata immediately before calling next', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'false');
    const logger = { log: vi.fn() };
    const next = vi.fn(() => expect(logger.log).toHaveBeenCalledOnce());
    createRequestLogger({ logger })({ method: 'POST', route: { path: '/channels/:channelId/stream' } }, {}, next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('logs method and path without query or body', () => {
    const req = {
      method: 'POST',
      path: '/channels/channel-id/stream',
      originalUrl: '/channels/channel-id/stream?token=query-secret',
      body: { message: 'body-secret' },
    };
    const { logger } = runRequest(req);
    expect(logger.log.mock.calls[0][0]).toMatch(/POST \/channels\/channel-id\/stream$/);
    expect(JSON.stringify(logger.log.mock.calls)).not.toContain('query-secret');
    expect(JSON.stringify(logger.log.mock.calls)).not.toContain('body-secret');
  });

  it('defaults to no headers when the environment variable is missing', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', undefined);
    const { logger } = runRequest({ method: 'GET', headers: { authorization: 'secret' } });
    expect(logger.log).toHaveBeenCalledOnce();
  });

  it('does not log the authorization key or its value', () => {
    expectSensitiveKeyExcluded('authorization');
  });

  it('does not log an authorization key surrounded by spaces', () => {
    expectSensitiveKeyExcluded(' Authorization ');
  });

  it('does not log an authorization key surrounded by tabs', () => {
    expectSensitiveKeyExcluded('\tauthorization\t');
  });

  it('does not log a cookie key surrounded by spaces', () => {
    expectSensitiveKeyExcluded(' COOKIE ');
  });

  it('does not log an Azure client secret key surrounded by spaces', () => {
    expectSensitiveKeyExcluded(' azure_client_secret ');
  });

  it('does not log an authorization key with mixed casing', () => {
    expectSensitiveKeyExcluded('AuThOrIzAtIoN');
  });

  it('does not throw when logging fails', () => {
    expect(() =>
      runRequest(
        { method: 'GET' },
        {
          log: () => {
            throw new Error('failure');
          },
        },
      ),
    ).not.toThrow();
  });
});

describe('Express integration', () => {
  it('uses the safe logger in the notification server', () => {
    const source = readFileSync(join(__dirname, 'server.js'), 'utf8');
    expect(source).toContain('app.use(createRequestLogger())');
    expect(source).not.toContain("console.log('Headers:', req.headers)");
    expect(source).not.toContain("console.log('Body:', req.body)");
    expect(source).not.toContain('req.originalUrl');
  });

  it('logs actual paths for matched and unmatched requests without query or body', async () => {
    const logger = { log: vi.fn() };
    const app = express();
    app.disable('x-powered-by');
    app.get('/early', (_req, res) => res.sendStatus(204));
    app.use(express.json());
    const requestLogger = createRequestLogger({ logger });
    app.use(requestLogger);
    app.post('/channels/:channelId/stream', (_req, res) => res.status(202).json({ response: 'response-secret' }));
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
      });
      const base = `http://127.0.0.1:${server.address().port}`;
      const early = await fetch(`${base}/early`);
      expect(early.status).toBe(204);
      expect(logger.log).not.toHaveBeenCalled();
      const response = await fetch(`${base}/channels/channel-secret/stream?token=query-secret`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer header-secret' },
        body: JSON.stringify({ message: 'body-secret' }),
      });
      expect(response.status).toBe(202);
      expect(await response.json()).toEqual({ response: 'response-secret' });
      const missing = await fetch(`${base}/unknown/path-secret?token=query-secret`);
      expect(missing.status).toBe(404);
      expect(logger.log.mock.calls[0][0]).toContain('POST /channels/channel-secret/stream');
      expect(logger.log.mock.calls[1][0]).toContain('GET /unknown/path-secret');
      const logs = JSON.stringify(logger.log.mock.calls);
      for (const secret of ['query-secret', 'header-secret', 'body-secret', 'response-secret']) {
        expect(logs).not.toContain(secret);
      }
    } finally {
      await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });
});
