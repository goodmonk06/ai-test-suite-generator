import { describe, it, expect } from 'vitest';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdSchema,
  createJobSchema,
} from '../schemas.js';

describe('Validation Schemas', () => {
  describe('createProjectSchema', () => {
    it('should validate a valid project creation request', () => {
      const validData = {
        name: 'Test Project',
        repoUrl: 'https://github.com/user/repo',
        language: 'typescript' as const,
      };

      const result = createProjectSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should use default language if not provided', () => {
      const data = {
        name: 'Test Project',
        repoUrl: 'https://github.com/user/repo',
      };

      const result = createProjectSchema.parse(data);
      expect(result.language).toBe('typescript');
    });

    it('should reject invalid URL', () => {
      const invalidData = {
        name: 'Test Project',
        repoUrl: 'not-a-url',
        language: 'typescript' as const,
      };

      expect(() => createProjectSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty name', () => {
      const invalidData = {
        name: '',
        repoUrl: 'https://github.com/user/repo',
        language: 'typescript' as const,
      };

      expect(() => createProjectSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid language', () => {
      const invalidData = {
        name: 'Test Project',
        repoUrl: 'https://github.com/user/repo',
        language: 'ruby',
      };

      expect(() => createProjectSchema.parse(invalidData)).toThrow();
    });
  });

  describe('updateProjectSchema', () => {
    it('should validate partial updates', () => {
      const validData = {
        name: 'Updated Name',
      };

      const result = updateProjectSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should allow empty object', () => {
      const result = updateProjectSchema.parse({});
      expect(result).toEqual({});
    });

    it('should reject invalid language in update', () => {
      const invalidData = {
        language: 'invalid',
      };

      expect(() => updateProjectSchema.parse(invalidData)).toThrow();
    });
  });

  describe('projectIdSchema', () => {
    it('should validate a valid CUID', () => {
      const validData = {
        id: 'clxxx123456789',
      };

      const result = projectIdSchema.parse(validData);
      expect(result).toEqual(validData);
    });
  });

  describe('createJobSchema', () => {
    it('should validate a valid job creation request', () => {
      const validData = {
        projectId: 'clxxx123456789',
        snapshotId: 'clyyy123456789',
        type: 'unit' as const,
      };

      const result = createJobSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should allow optional snapshotId', () => {
      const validData = {
        projectId: 'clxxx123456789',
        type: 'integration' as const,
      };

      const result = createJobSchema.parse(validData);
      expect(result.snapshotId).toBeUndefined();
    });

    it('should reject invalid test type', () => {
      const invalidData = {
        projectId: 'clxxx123456789',
        type: 'invalid',
      };

      expect(() => createJobSchema.parse(invalidData)).toThrow();
    });
  });
});
