import { describe, it, expect } from 'vitest';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdSchema,
  createJobSchema,
  createTestTemplateSchema,
  updateTestTemplateSchema,
  createAnalysisRuleSchema,
  updateAnalysisRuleSchema,
  createProjectTagSchema,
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
      expect(result.name).toBe('Test Project');
      expect(result.repoUrl).toBe('https://github.com/user/repo');
      expect(result.language).toBe('typescript');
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
      expect(result.projectId).toBe('clxxx123456789');
      expect(result.snapshotId).toBe('clyyy123456789');
      expect(result.type).toBe('unit');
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

  describe('createTestTemplateSchema', () => {
    it('should validate a valid template creation request', () => {
      const validData = {
        name: 'Jest Unit Test',
        description: 'Standard Jest unit test',
        framework: 'jest' as const,
        language: 'typescript' as const,
        template: 'describe("{{name}}", () => { it("should work", () => {}); });',
      };

      const result = createTestTemplateSchema.parse(validData);
      expect(result.name).toBe(validData.name);
      expect(result.framework).toBe('jest');
    });

    it('should use defaults for optional fields', () => {
      const data = {
        name: 'Test Template',
        framework: 'vitest' as const,
        language: 'javascript' as const,
        template: 'test template content',
      };

      const result = createTestTemplateSchema.parse(data);
      expect(result.isPublic).toBe(false);
      expect(result.isActive).toBe(true);
      expect(result.variables).toEqual([]);
    });

    it('should validate template with variables', () => {
      const data = {
        name: 'Parameterized Template',
        framework: 'mocha' as const,
        language: 'typescript' as const,
        template: 'describe("{{name}}", () => {});',
        variables: [
          { name: 'name', description: 'Test name' },
          { name: 'value', description: 'Expected value', defaultValue: 42 },
        ],
      };

      const result = createTestTemplateSchema.parse(data);
      expect(result.variables).toHaveLength(2);
    });

    it('should reject invalid framework', () => {
      const invalidData = {
        name: 'Test',
        framework: 'invalid',
        language: 'typescript' as const,
        template: 'test',
      };

      expect(() => createTestTemplateSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty template', () => {
      const invalidData = {
        name: 'Test',
        framework: 'jest' as const,
        language: 'typescript' as const,
        template: '',
      };

      expect(() => createTestTemplateSchema.parse(invalidData)).toThrow();
    });
  });

  describe('updateTestTemplateSchema', () => {
    it('should validate partial updates', () => {
      const validData = {
        name: 'Updated Template',
      };

      const result = updateTestTemplateSchema.parse(validData);
      expect(result.name).toBe('Updated Template');
    });

    it('should allow updating isActive flag', () => {
      const data = {
        isActive: false,
      };

      const result = updateTestTemplateSchema.parse(data);
      expect(result.isActive).toBe(false);
    });

    it('should allow empty object', () => {
      const result = updateTestTemplateSchema.parse({});
      expect(result).toEqual({});
    });
  });

  describe('createAnalysisRuleSchema', () => {
    it('should validate a valid rule creation request', () => {
      const validData = {
        name: 'Complexity Check',
        description: 'Check cyclomatic complexity',
        ruleType: 'complexity' as const,
        config: { threshold: 10 },
      };

      const result = createAnalysisRuleSchema.parse(validData);
      expect(result.name).toBe('Complexity Check');
      expect(result.ruleType).toBe('complexity');
    });

    it('should validate with projectId', () => {
      const data = {
        projectId: 'clxxx123456789',
        name: 'Project Rule',
        ruleType: 'pattern' as const,
        config: { pattern: '^test_' },
      };

      const result = createAnalysisRuleSchema.parse(data);
      expect(result.projectId).toBe('clxxx123456789');
    });

    it('should use defaults for optional fields', () => {
      const data = {
        name: 'Test Rule',
        ruleType: 'exclusion' as const,
        config: { exclude: ['*.test.ts'] },
      };

      const result = createAnalysisRuleSchema.parse(data);
      expect(result.isActive).toBe(true);
      expect(result.priority).toBe(100);
    });

    it('should validate all rule types', () => {
      const types = ['complexity', 'pattern', 'exclusion', 'inclusion'] as const;

      types.forEach(type => {
        const data = {
          name: `${type} rule`,
          ruleType: type,
          config: {},
        };

        const result = createAnalysisRuleSchema.parse(data);
        expect(result.ruleType).toBe(type);
      });
    });

    it('should reject invalid priority', () => {
      const invalidData = {
        name: 'Test',
        ruleType: 'complexity' as const,
        config: {},
        priority: 2000,
      };

      expect(() => createAnalysisRuleSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid ruleType', () => {
      const invalidData = {
        name: 'Test',
        ruleType: 'invalid',
        config: {},
      };

      expect(() => createAnalysisRuleSchema.parse(invalidData)).toThrow();
    });
  });

  describe('updateAnalysisRuleSchema', () => {
    it('should validate partial updates', () => {
      const validData = {
        config: { newKey: 'newValue' },
      };

      const result = updateAnalysisRuleSchema.parse(validData);
      expect(result.config).toEqual({ newKey: 'newValue' });
    });

    it('should allow updating isActive flag', () => {
      const data = {
        isActive: false,
      };

      const result = updateAnalysisRuleSchema.parse(data);
      expect(result.isActive).toBe(false);
    });

    it('should allow empty object', () => {
      const result = updateAnalysisRuleSchema.parse({});
      expect(result).toEqual({});
    });
  });

  describe('createProjectTagSchema', () => {
    it('should validate a valid tag creation request', () => {
      const validData = {
        projectId: 'clxxx123456789',
        name: 'production',
      };

      const result = createProjectTagSchema.parse(validData);
      expect(result.name).toBe('production');
    });

    it('should use default color if not provided', () => {
      const data = {
        projectId: 'clxxx123456789',
        name: 'test',
      };

      const result = createProjectTagSchema.parse(data);
      expect(result.color).toBe('#3B82F6');
    });

    it('should validate custom color', () => {
      const data = {
        projectId: 'clxxx123456789',
        name: 'critical',
        color: '#FF0000',
      };

      const result = createProjectTagSchema.parse(data);
      expect(result.color).toBe('#FF0000');
    });

    it('should reject invalid color format', () => {
      const invalidData = {
        projectId: 'clxxx123456789',
        name: 'test',
        color: 'red',
      };

      expect(() => createProjectTagSchema.parse(invalidData)).toThrow();
    });

    it('should reject tag name that is too long', () => {
      const invalidData = {
        projectId: 'clxxx123456789',
        name: 'a'.repeat(51),
      };

      expect(() => createProjectTagSchema.parse(invalidData)).toThrow();
    });
  });
});
