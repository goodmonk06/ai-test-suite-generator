import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  EventEmitter,
  ProjectCreatedEvent,
  JobCompletedEvent,
  JobFailedEvent,
} from '../DomainEvents.js';

describe('EventEmitter', () => {
  let emitter: EventEmitter;

  beforeEach(() => {
    emitter = new EventEmitter();
  });

  describe('on and emit', () => {
    it('should register and call event handler', async () => {
      const handler = vi.fn();

      emitter.on('project.created', handler);

      const event: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '123',
          name: 'Test Project',
          language: 'typescript',
        },
      };

      await emitter.emit(event);

      expect(handler).toHaveBeenCalledWith(event);
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should call multiple handlers for same event', async () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      emitter.on('job.completed', handler1);
      emitter.on('job.completed', handler2);

      const event: JobCompletedEvent = {
        type: 'job.completed',
        timestamp: new Date(),
        data: {
          jobId: '456',
          projectId: '123',
          type: 'unit',
          duration: 1000,
          resultPath: '/path/to/tests',
        },
      };

      await emitter.emit(event);

      expect(handler1).toHaveBeenCalledWith(event);
      expect(handler2).toHaveBeenCalledWith(event);
    });

    it('should handle async handlers', async () => {
      const handler = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      emitter.on('project.created', handler);

      const event: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '789',
          name: 'Async Project',
          language: 'javascript',
        },
      };

      await emitter.emit(event);

      expect(handler).toHaveBeenCalledWith(event);
    });

    it('should not fail if no handlers registered', async () => {
      const event: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '999',
          name: 'No Handlers',
          language: 'python',
        },
      };

      await expect(emitter.emit(event)).resolves.not.toThrow();
    });

    it('should handle handler errors gracefully', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const errorHandler = vi.fn(() => {
        throw new Error('Handler error');
      });
      const successHandler = vi.fn();

      emitter.on('job.failed', errorHandler);
      emitter.on('job.failed', successHandler);

      const event: JobFailedEvent = {
        type: 'job.failed',
        timestamp: new Date(),
        data: {
          jobId: '111',
          projectId: '222',
          type: 'integration',
          error: 'Test error',
        },
      };

      // Should not throw even though one handler errors
      await emitter.emit(event);

      // Both handlers should have been called
      expect(errorHandler).toHaveBeenCalled();
      expect(successHandler).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error in event handler'),
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('off', () => {
    it('should unregister event handler', async () => {
      const handler = vi.fn();

      emitter.on('project.created', handler);
      emitter.off('project.created', handler);

      const event: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '333',
          name: 'Unregistered',
          language: 'go',
        },
      };

      await emitter.emit(event);

      expect(handler).not.toHaveBeenCalled();
    });

    it('should only remove specific handler', async () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      emitter.on('job.completed', handler1);
      emitter.on('job.completed', handler2);

      emitter.off('job.completed', handler1);

      const event: JobCompletedEvent = {
        type: 'job.completed',
        timestamp: new Date(),
        data: {
          jobId: '444',
          projectId: '555',
          type: 'contract',
          duration: 500,
          resultPath: '/tests',
        },
      };

      await emitter.emit(event);

      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalled();
    });
  });

  describe('getEventTypes', () => {
    it('should return registered event types', () => {
      emitter.on('project.created', vi.fn());
      emitter.on('job.completed', vi.fn());

      const types = emitter.getEventTypes();

      expect(types).toContain('project.created');
      expect(types).toContain('job.completed');
    });

    it('should return empty array if no handlers', () => {
      const types = emitter.getEventTypes();

      expect(types).toEqual([]);
    });
  });

  describe('clear', () => {
    it('should remove all handlers', async () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      emitter.on('project.created', handler1);
      emitter.on('job.completed', handler2);

      emitter.clear();

      const event1: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '666',
          name: 'Cleared',
          language: 'typescript',
        },
      };

      await emitter.emit(event1);

      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).not.toHaveBeenCalled();
      expect(emitter.getEventTypes()).toEqual([]);
    });
  });

  describe('event metadata', () => {
    it('should support metadata in events', async () => {
      const handler = vi.fn();

      emitter.on('project.created', handler);

      const event: ProjectCreatedEvent = {
        type: 'project.created',
        timestamp: new Date(),
        data: {
          projectId: '777',
          name: 'With Metadata',
          language: 'typescript',
        },
        metadata: {
          userId: 'user-123',
          source: 'api',
          correlationId: 'corr-456',
        },
      };

      await emitter.emit(event);

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({
            userId: 'user-123',
            source: 'api',
            correlationId: 'corr-456',
          }),
        })
      );
    });
  });
});
