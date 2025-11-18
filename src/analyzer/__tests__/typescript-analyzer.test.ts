import { describe, it, expect, beforeEach } from 'vitest';
import { TypeScriptAnalyzer } from '../typescript-analyzer.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('TypeScriptAnalyzer', () => {
  let analyzer: TypeScriptAnalyzer;

  beforeEach(() => {
    analyzer = new TypeScriptAnalyzer();
  });

  describe('analyzeProject', () => {
    it('should analyze the example library and find exported functions', () => {
      const exampleLibPath = path.join(process.cwd(), 'example-lib/src/**/*.ts');
      analyzer.addSourceFiles(exampleLibPath);

      const analysis = analyzer.analyzeProject();

      expect(analysis.language).toBe('typescript');
      expect(analysis.modules.length).toBeGreaterThan(0);

      // Should find calculator functions
      const calculatorModule = analysis.modules.find(m => m.filePath.includes('calculator'));
      expect(calculatorModule).toBeDefined();
      expect(calculatorModule?.functions.length).toBeGreaterThan(0);

      // Check for specific functions
      const addFunction = calculatorModule?.functions.find(f => f.name === 'add');
      expect(addFunction).toBeDefined();
      expect(addFunction?.parameters).toHaveLength(2);
      expect(addFunction?.isExported).toBe(true);
    });

    it('should analyze classes and their methods', () => {
      const exampleLibPath = path.join(process.cwd(), 'example-lib/src/**/*.ts');
      analyzer.addSourceFiles(exampleLibPath);

      const analysis = analyzer.analyzeProject();

      // Should find UserManager class
      const userManagerModule = analysis.modules.find(m => m.filePath.includes('user-manager'));
      expect(userManagerModule).toBeDefined();
      expect(userManagerModule?.classes.length).toBeGreaterThan(0);

      const userManagerClass = userManagerModule?.classes.find(c => c.name === 'UserManager');
      expect(userManagerClass).toBeDefined();
      expect(userManagerClass?.isExported).toBe(true);
      expect(userManagerClass?.methods.length).toBeGreaterThan(0);

      // Check for specific methods
      const addUserMethod = userManagerClass?.methods.find(m => m.name === 'addUser');
      expect(addUserMethod).toBeDefined();
      expect(addUserMethod?.isPublic).toBe(true);
    });

    it('should capture function signatures correctly', () => {
      const exampleLibPath = path.join(process.cwd(), 'example-lib/src/**/*.ts');
      analyzer.addSourceFiles(exampleLibPath);

      const analysis = analyzer.analyzeProject();
      const calculatorModule = analysis.modules.find(m => m.filePath.includes('calculator'));
      const divideFunction = calculatorModule?.functions.find(f => f.name === 'divide');

      expect(divideFunction).toBeDefined();
      expect(divideFunction?.parameters).toHaveLength(2);
      expect(divideFunction?.parameters[0].name).toBe('a');
      expect(divideFunction?.parameters[0].type).toContain('number');
      expect(divideFunction?.returnType).toContain('number');
    });

    it('should skip test files', () => {
      // If we add test files, they should be skipped
      const analysis = analyzer.analyzeProject();

      const hasTestFiles = analysis.modules.some(m =>
        m.filePath.includes('.test.') || m.filePath.includes('.spec.')
      );

      expect(hasTestFiles).toBe(false);
    });

    it('should handle projects with no analyzable files gracefully', () => {
      const analysis = analyzer.analyzeProject();

      expect(analysis.language).toBe('typescript');
      expect(analysis.modules).toEqual([]);
      expect(analysis.analyzedAt).toBeInstanceOf(Date);
    });
  });
});
