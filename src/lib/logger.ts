/**
 * Centralized logging utility with context support.
 * In production, this can be replaced with Winston, Pino, or similar.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  [key: string]: any;
}

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: Error, context?: LogContext): void;
  child(defaultContext: LogContext): Logger;
}

class ConsoleLogger implements Logger {
  private defaultContext: LogContext;
  private minLevel: LogLevel;

  constructor(defaultContext: LogContext = {}, minLevel: LogLevel = 'info') {
    this.defaultContext = defaultContext;
    this.minLevel = minLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) >= levels.indexOf(this.minLevel);
  }

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const combinedContext = { ...this.defaultContext, ...context };
    const contextStr = Object.keys(combinedContext).length > 0
      ? ` ${JSON.stringify(combinedContext)}`
      : '';

    return `[${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}`;
  }

  debug(message: string, context?: LogContext): void {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage('debug', message, context));
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.shouldLog('info')) {
      console.info(this.formatMessage('info', message, context));
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, context));
    }
  }

  error(message: string, error?: Error, context?: LogContext): void {
    if (this.shouldLog('error')) {
      const errorContext = error ? {
        ...context,
        error: {
          message: error.message,
          stack: error.stack,
          name: error.name,
        },
      } : context;
      console.error(this.formatMessage('error', message, errorContext));
    }
  }

  child(defaultContext: LogContext): Logger {
    return new ConsoleLogger(
      { ...this.defaultContext, ...defaultContext },
      this.minLevel
    );
  }
}

// Create default logger instance
export const logger = new ConsoleLogger(
  {},
  (process.env.LOG_LEVEL as LogLevel) || 'info'
);

// Create logger for specific contexts
export function createLogger(context: LogContext): Logger {
  return logger.child(context);
}
