import "server-only";

export type LogLevel = "info" | "warn" | "error";

export interface LogMeta {
  route: string;
  requestId?: string | undefined;
  wallet?: string | undefined;
  claimedWallet?: string | undefined;
  action?: string | undefined;
  errorCategory?: string | undefined;
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  route: string;
  requestId: string;
  [key: string]: unknown;
}

function writeLog(level: LogLevel, event: string, meta: LogMeta) {
  const { route, requestId, ...rest } = meta;
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    route,
    requestId: requestId ?? "unknown",
    ...rest,
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (event: string, meta: LogMeta) => writeLog("info", event, meta),
  warn: (event: string, meta: LogMeta) => writeLog("warn", event, meta),
  error: (event: string, meta: LogMeta) => writeLog("error", event, meta),
};
