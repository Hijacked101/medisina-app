import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Tiny leveled logger (no dependencies). Set LOG_LEVEL in the environment:
 *
 *   error | warn | info (default) | verbose | debug
 *
 *   info     startup + one line per request (method, path, status, ms, user, error code)
 *   verbose  + auth decisions, every DB call (table, status, ms), request query, domain events
 *   debug    + DB query filters, request/response bodies (secrets redacted)
 *
 * `debug` can contain personal data (names, chat messages, prescriptions): keep it
 * out of production (RA 10173). Credentials, tokens and PINs are always redacted.
 */
export const LEVELS = ['error', 'warn', 'info', 'verbose', 'debug'] as const;
export type LogLevel = (typeof LEVELS)[number];

const RANK: Record<LogLevel, number> = { error: 0, warn: 1, info: 2, verbose: 3, debug: 4 };

const raw = process.env.LOG_LEVEL?.trim().toLowerCase();
const requested = LEVELS.find((l) => l === raw);
export const LOG_LEVEL: LogLevel = requested ?? 'info';

/** Per-request context, so every log line inside a request carries its id. */
export const requestContext = new AsyncLocalStorage<{ reqId: string }>();

const SENSITIVE = /authorization|cookie|token|password|secret|api[-_]?key|service[-_]?role|pin$|pickup_pin|^pin_/i;
const MAX_STRING = 300;

/** Deep copy with sensitive keys masked and long strings truncated. */
export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value;
  if (value === null || typeof value !== 'object') return value;
  if (depth >= 5) return '[…]';
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = SENSITIVE.test(k) ? '[redacted]' : redact(v, depth + 1);
  return out;
}

/** Redacts a JSON text body for logging; never dumps raw non-JSON text. */
export function redactJson(text: string, max = 1000): string {
  try {
    const s = JSON.stringify(redact(JSON.parse(text)));
    return s.length > max ? `${s.slice(0, max)}…` : s;
  } catch {
    return '[non-json body]';
  }
}

function fmt(v: unknown): string {
  if (v instanceof Error) return JSON.stringify(v.message);
  if (typeof v === 'string') return /^[\w@:./+-]+$/.test(v) ? v : JSON.stringify(v);
  if (v !== null && typeof v === 'object') return JSON.stringify(redact(v));
  return String(v);
}

type Fields = Record<string, unknown>;

function write(level: LogLevel, msg: string, fields?: Fields): void {
  if (RANK[level] > RANK[LOG_LEVEL]) return;

  const reqId = requestContext.getStore()?.reqId;
  const kv = Object.entries(fields ?? {})
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${fmt(v)}`);

  let line = [new Date().toISOString(), level.toUpperCase().padEnd(7), reqId ? `[${reqId}]` : '', msg, ...kv]
    .filter(Boolean)
    .join(' ');

  const err = fields?.err;
  if (err instanceof Error && err.stack && (level === 'error' || LOG_LEVEL === 'debug')) {
    line += `\n${err.stack}`;
  }

  (level === 'error' ? console.error : level === 'warn' ? console.warn : console.log)(line);
}

export const log = {
  error: (msg: string, fields?: Fields) => write('error', msg, fields),
  warn: (msg: string, fields?: Fields) => write('warn', msg, fields),
  info: (msg: string, fields?: Fields) => write('info', msg, fields),
  verbose: (msg: string, fields?: Fields) => write('verbose', msg, fields),
  debug: (msg: string, fields?: Fields) => write('debug', msg, fields),
  /** Cheap guard before building expensive log fields. */
  enabled: (level: LogLevel) => RANK[level] <= RANK[LOG_LEVEL],
};

if (process.env.LOG_LEVEL && !requested) {
  log.warn(`Unknown LOG_LEVEL "${process.env.LOG_LEVEL}"; using "info". Valid: ${LEVELS.join(', ')}`);
}
