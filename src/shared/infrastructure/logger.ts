export type LogLevel = 'info' | 'warn' | 'error';

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|cookie|signature|apikey|api_key|credential/i;

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, depth + 1));
  }
  if (typeof value === 'object') {
    if (value instanceof Error) {
      return {
        name: value.name,
        message: value.message,
      };
    }
    const output: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        output[k] = '[REDACTED]';
      } else {
        output[k] = redactSensitiveData(v, depth + 1);
      }
    }
    return output;
  }
  return value;
}

export function createStructuredLogEntry(
  level: LogLevel,
  event: string,
  context?: Record<string, unknown>,
): string {
  return JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(context ? { context: redactSensitiveData(context) } : {}),
  });
}

export const logger = {
  info(event: string, context?: Record<string, unknown>) {
    console.info(createStructuredLogEntry('info', event, context));
  },
  warn(event: string, context?: Record<string, unknown>) {
    console.warn(createStructuredLogEntry('warn', event, context));
  },
  error(event: string, context?: Record<string, unknown>) {
    console.error(createStructuredLogEntry('error', event, context));
  },
};
