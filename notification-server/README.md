# Notification server

## Request logging

Request logs are JSON. `LOG_REQUEST_HEADERS=true` enables header logging; it is disabled by default. `LOG_LEVEL=info` (the default, including unrecognized values) redacts `x-real-ip` and `x-forwarded-for`; `LOG_LEVEL=trace` logs their values when header logging is enabled. Both values are case-insensitive. Known credential headers remain redacted at either level. Other headers can contain sensitive data and are logged as received. These settings apply to request logging only; they do not filter the service's other console logs. Request paths include path parameters.
