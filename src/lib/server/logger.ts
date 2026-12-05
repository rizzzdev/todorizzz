export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogContext {
  requestId?: string;
  userId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  ip?: string;
  userAgent?: string;
  error?: unknown;
  [key: string]: unknown;
}

function safeSerialize(obj: unknown): unknown {
  if (obj instanceof Error) {
    return {
      name: obj.name,
      message: obj.message,
      stack: obj.stack
    };
  }
  if (typeof obj === 'object' && obj !== null) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch {
      return String(obj);
    }
  }
  return obj;
}

class StructuredLogger {
  private formatLog(level: LogLevel, message: string, context?: LogContext): string {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(context ? { context: safeSerialize(context) } : {})
    };
    return JSON.stringify(entry);
  }

  debug(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV === 'production' && !process.env.DEBUG) return;
    console.debug(this.formatLog('DEBUG', message, context));
  }

  info(message: string, context?: LogContext): void {
    console.log(this.formatLog('INFO', message, context));
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatLog('WARN', message, context));
  }

  error(message: string, context?: LogContext): void {
    console.error(this.formatLog('ERROR', message, context));
  }
}

export const logger = new StructuredLogger();
