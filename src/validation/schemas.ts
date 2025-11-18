import { z } from 'zod';

// Project schemas
export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  repoUrl: z.string().url('Must be a valid URL'),
  language: z.enum(['typescript', 'javascript', 'python', 'go']).default('typescript'),
  description: z.string().optional(),
  status: z.enum(['active', 'archived', 'paused']).default('active').optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium').optional(),
  settings: z.record(z.string(), z.any()).default({}).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  repoUrl: z.string().url().optional(),
  language: z.enum(['typescript', 'javascript', 'python', 'go']).optional(),
  description: z.string().optional(),
  status: z.enum(['active', 'archived', 'paused']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  settings: z.record(z.string(), z.any()).optional(),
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
  templateId: z.string().cuid().optional(),
  type: z.enum(['unit', 'integration', 'contract']),
  priority: z.enum(['low', 'normal', 'high']).default('normal').optional(),
});

export const listJobsSchema = z.object({
  projectId: z.string().cuid().optional(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'cancelled']).optional(),
  limit: z.number().int().positive().max(100).default(50).optional(),
});

// TestTemplate schemas
export const createTestTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  framework: z.enum(['jest', 'vitest', 'mocha', 'ava']),
  language: z.enum(['typescript', 'javascript', 'python']),
  template: z.string().min(1),
  variables: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    defaultValue: z.any().optional(),
  })).default([]).optional(),
  isPublic: z.boolean().default(false).optional(),
  isActive: z.boolean().default(true).optional(),
});

export const updateTestTemplateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  framework: z.enum(['jest', 'vitest', 'mocha', 'ava']).optional(),
  language: z.enum(['typescript', 'javascript', 'python']).optional(),
  template: z.string().min(1).optional(),
  variables: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    defaultValue: z.any().optional(),
  })).optional(),
  isPublic: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

// AnalysisRule schemas
export const createAnalysisRuleSchema = z.object({
  projectId: z.string().cuid().optional(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  ruleType: z.enum(['complexity', 'pattern', 'exclusion', 'inclusion']),
  config: z.record(z.string(), z.any()),
  isActive: z.boolean().default(true).optional(),
  priority: z.number().int().min(1).max(1000).default(100).optional(),
});

export const updateAnalysisRuleSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  ruleType: z.enum(['complexity', 'pattern', 'exclusion', 'inclusion']).optional(),
  config: z.record(z.string(), z.any()).optional(),
  isActive: z.boolean().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
});

// ProjectTag schemas
export const createProjectTagSchema = z.object({
  projectId: z.string().cuid(),
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).default('#3B82F6').optional(),
});

export const updateProjectTagSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
});

// Type exports
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectIdInput = z.infer<typeof projectIdSchema>;
export type AnalyzeProjectInput = z.infer<typeof analyzeProjectSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type ListJobsInput = z.infer<typeof listJobsSchema>;
export type CreateTestTemplateInput = z.infer<typeof createTestTemplateSchema>;
export type UpdateTestTemplateInput = z.infer<typeof updateTestTemplateSchema>;
export type CreateAnalysisRuleInput = z.infer<typeof createAnalysisRuleSchema>;
export type UpdateAnalysisRuleInput = z.infer<typeof updateAnalysisRuleSchema>;
export type CreateProjectTagInput = z.infer<typeof createProjectTagSchema>;
export type UpdateProjectTagInput = z.infer<typeof updateProjectTagSchema>;
