/**
 * Domain events for integration with other services.
 * Events are emitted at key points in the application lifecycle.
 */

export type DomainEventType =
  | 'project.created'
  | 'project.updated'
  | 'project.deleted'
  | 'project.analyzed'
  | 'snapshot.created'
  | 'job.created'
  | 'job.started'
  | 'job.completed'
  | 'job.failed'
  | 'template.created'
  | 'template.used'
  | 'rule.created'
  | 'rule.applied';

export interface DomainEvent<T = any> {
  type: DomainEventType;
  timestamp: Date;
  data: T;
  metadata?: {
    userId?: string;
    source?: string;
    correlationId?: string;
  };
}

export interface ProjectCreatedEvent extends DomainEvent<{
  projectId: string;
  name: string;
  language: string;
}> {
  type: 'project.created';
}

export interface ProjectAnalyzedEvent extends DomainEvent<{
  projectId: string;
  snapshotId: string;
  modulesCount: number;
  functionsCount: number;
  classesCount: number;
}> {
  type: 'project.analyzed';
}

export interface JobCompletedEvent extends DomainEvent<{
  jobId: string;
  projectId: string;
  type: string;
  duration: number;
  resultPath: string;
}> {
  type: 'job.completed';
}

export interface JobFailedEvent extends DomainEvent<{
  jobId: string;
  projectId: string;
  type: string;
  error: string;
}> {
  type: 'job.failed';
}

/**
 * Event handler function type
 */
export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => void | Promise<void>;

/**
 * Simple event emitter for domain events.
 * In production, this could be replaced with RabbitMQ, Kafka, etc.
 */
export class EventEmitter {
  private handlers: Map<DomainEventType, Set<EventHandler>> = new Map();

  /**
   * Register a handler for a specific event type
   */
  on<T extends DomainEvent>(eventType: DomainEventType, handler: EventHandler<T>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    this.handlers.get(eventType)!.add(handler as EventHandler);
  }

  /**
   * Unregister a handler
   */
  off<T extends DomainEvent>(eventType: DomainEventType, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      handlers.delete(handler as EventHandler);
    }
  }

  /**
   * Emit an event to all registered handlers
   */
  async emit(event: DomainEvent): Promise<void> {
    const handlers = this.handlers.get(event.type);
    if (handlers) {
      const promises = Array.from(handlers).map(handler =>
        Promise.resolve().then(() => handler(event)).catch(error => {
          console.error(`Error in event handler for ${event.type}:`, error);
        })
      );
      await Promise.all(promises);
    }
  }

  /**
   * Get all registered event types
   */
  getEventTypes(): DomainEventType[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Clear all handlers
   */
  clear(): void {
    this.handlers.clear();
  }
}

// Global event emitter instance
export const eventEmitter = new EventEmitter();
