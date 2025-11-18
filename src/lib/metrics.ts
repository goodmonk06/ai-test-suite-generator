/**
 * Metrics tracking abstraction.
 * In production, this can be replaced with Prometheus, Datadog, etc.
 */

export interface MetricLabels {
  [key: string]: string | number;
}

export interface Metrics {
  recordCounter(name: string, value?: number, labels?: MetricLabels): void;
  recordGauge(name: string, value: number, labels?: MetricLabels): void;
  recordHistogram(name: string, value: number, labels?: MetricLabels): void;
  recordTiming(name: string, durationMs: number, labels?: MetricLabels): void;
  startTimer(name: string, labels?: MetricLabels): () => void;
}

class InMemoryMetrics implements Metrics {
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();
  private timings: Map<string, number[]> = new Map();

  private getKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name;
    }

    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join(',');

    return `${name}{${labelStr}}`;
  }

  recordCounter(name: string, value: number = 1, labels?: MetricLabels): void {
    const key = this.getKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);
  }

  recordGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.getKey(name, labels);
    this.gauges.set(key, value);
  }

  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.getKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);
  }

  recordTiming(name: string, durationMs: number, labels?: MetricLabels): void {
    const key = this.getKey(name, labels);
    const timings = this.timings.get(key) || [];
    timings.push(durationMs);
    this.timings.set(key, timings);
  }

  /**
   * Start a timer and return a function to stop it
   */
  startTimer(name: string, labels?: MetricLabels): () => void {
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      this.recordTiming(name, duration, labels);
    };
  }

  /**
   * Get all recorded metrics (useful for debugging and testing)
   */
  getMetrics() {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      histograms: Object.fromEntries(this.histograms),
      timings: Object.fromEntries(this.timings),
    };
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
    this.timings.clear();
  }
}

// Global metrics instance
export const metrics = new InMemoryMetrics();

/**
 * Utility to time async operations
 */
export async function timeAsync<T>(
  name: string,
  fn: () => Promise<T>,
  labels?: MetricLabels
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;
    metrics.recordTiming(name, duration, labels);
    metrics.recordCounter(`${name}.success`, 1, labels);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    metrics.recordTiming(name, duration, { ...labels, status: 'error' });
    metrics.recordCounter(`${name}.error`, 1, labels);
    throw error;
  }
}

/**
 * Utility to time sync operations
 */
export function timeSync<T>(
  name: string,
  fn: () => T,
  labels?: MetricLabels
): T {
  const start = Date.now();
  try {
    const result = fn();
    const duration = Date.now() - start;
    metrics.recordTiming(name, duration, labels);
    metrics.recordCounter(`${name}.success`, 1, labels);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    metrics.recordTiming(name, duration, { ...labels, status: 'error' });
    metrics.recordCounter(`${name}.error`, 1, labels);
    throw error;
  }
}
