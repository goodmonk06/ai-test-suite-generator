import { z } from 'zod';

// Project schemas
export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  repoUrl: z.string().url('Must be a valid URL'),
  language: z.enum(['typescript', 'javascript', 'python', 'go']).default('typescript'),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  repoUrl: z.string().url().optional(),
  language: z.enum(['typescript', 'javascript', 'python', 'go']).optional(),
});

export const projectIdSchema = z.object({
  id: z.string().cuid(),
});

// Snapshot schemas
export const analyzeProjectSchema = z.object({
  branch: z.string().default('main'),
});

// Job schemas
export const createJobSchema = z.object({
  projectId: z.string().cuid(),
  snapshotId: z.string().cuid().optional(),
  type: z.enum(['unit', 'integration', 'contract']),
});

export const listJobsSchema = z.object({
  projectId: z.string().cuid().optional(),
  status: z.enum(['pending', 'running', 'completed', 'failed']).optional(),
  limit: z.number().int().positive().max(100).default(50).optional(),
});

// Type exports
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectIdInput = z.infer<typeof projectIdSchema>;
export type AnalyzeProjectInput = z.infer<typeof analyzeProjectSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type ListJobsInput = z.infer<typeof listJobsSchema>;
