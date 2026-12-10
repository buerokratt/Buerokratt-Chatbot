import { afterEach, describe, expect, it, vi } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('./config.js');

describe('config', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('enables request header logging for true irrespective of case', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'TrUe');
    expect(config.serverConfig.logRequestHeaders).toBe(true);
  });

  it('disables request header logging when the setting is false', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', 'false');
    expect(config.serverConfig.logRequestHeaders).toBe(false);
  });

  it('disables request header logging when the setting is missing', () => {
    vi.stubEnv('LOG_REQUEST_HEADERS', undefined);
    expect(config.serverConfig.logRequestHeaders).toBe(false);
  });

  it('accepts trace case-insensitively and defaults unknown log levels to info', () => {
    vi.stubEnv('LOG_LEVEL', 'TrAcE');
    expect(config.serverConfig.logLevel).toBe('trace');
    vi.stubEnv('LOG_LEVEL', 'unknown');
    expect(config.serverConfig.logLevel).toBe('info');
    vi.stubEnv('LOG_LEVEL', undefined);
    expect(config.serverConfig.logLevel).toBe('info');
  });

  it('should export openSearchConfig with required properties', () => {
    expect(config.openSearchConfig).toBeDefined();
    expect(config.openSearchConfig.notificationIndex).toBe('notifications');
    expect(config.openSearchConfig.chatQueueIndex).toBe('chatqueue');
    expect(config.openSearchConfig.ssl).toBeDefined();
    expect(config.openSearchConfig.ssl.rejectUnauthorized).toBe(false);
  });

  it('should export serverConfig with required properties', () => {
    expect(config.serverConfig).toBeDefined();
    expect(config.serverConfig.port).toBeDefined();
    expect(config.serverConfig.refreshInterval).toBeDefined();
    expect(config.serverConfig.queueRefreshInterval).toBeDefined();
  });

  it('should have getUrl function that returns a valid URL string', () => {
    expect(config.openSearchConfig.getUrl).toBeDefined();
    expect(typeof config.openSearchConfig.getUrl).toBe('function');

    const url = config.openSearchConfig.getUrl();
    expect(typeof url).toBe('string');
    expect(url).toMatch(/^https?:\/\//);
  });

  it('should have retry_on_conflict set to 6', () => {
    expect(config.openSearchConfig.retry_on_conflict).toBe(6);
  });
});
