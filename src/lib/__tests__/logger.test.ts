import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logger, createLogger } from '../logger.js';

describe('Logger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('logger instance', () => {
    it('should log info messages', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      logger.info('Test message');

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('[INFO]');
      expect(logMessage).toContain('Test message');
    });

    it('should log with context', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      logger.info('Test message', { userId: '123', action: 'create' });

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('userId');
      expect(logMessage).toContain('123');
    });

    it('should log error with error object', () => {
      const consoleSpy = vi.spyOn(console, 'error');
      const error = new Error('Test error');

      logger.error('Something failed', error);

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('[ERROR]');
      expect(logMessage).toContain('Something failed');
      expect(logMessage).toContain('Test error');
    });

    it('should log warn messages', () => {
      const consoleSpy = vi.spyOn(console, 'warn');

      logger.warn('Warning message');

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('[WARN]');
      expect(logMessage).toContain('Warning message');
    });
  });

  describe('child logger', () => {
    it('should create child logger with default context', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      const childLogger = createLogger({ service: 'test-service' });
      childLogger.info('Child message');

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('test-service');
      expect(logMessage).toContain('Child message');
    });

    it('should merge child context with message context', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      const childLogger = createLogger({ service: 'auth' });
      childLogger.info('Login attempt', { userId: '456' });

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('auth');
      expect(logMessage).toContain('456');
    });
  });

  describe('log formatting', () => {
    it('should include timestamp', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      logger.info('Test');

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      // Check for ISO timestamp format
      expect(logMessage).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\]/);
    });

    it('should include log level', () => {
      const consoleSpy = vi.spyOn(console, 'info');

      logger.info('Test');

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('[INFO]');
    });

    it('should format error with stack trace', () => {
      const consoleSpy = vi.spyOn(console, 'error');
      const error = new Error('Test error');

      logger.error('Failed', error);

      expect(consoleSpy).toHaveBeenCalled();
      const logMessage = consoleSpy.mock.calls[0][0];
      expect(logMessage).toContain('"stack"');
    });
  });
});
