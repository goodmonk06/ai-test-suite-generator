import OpenAI from 'openai';
import { FunctionSignature, ClassInfo, MethodInfo } from '../analyzer/types.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface TestGenerationOptions {
  type: 'unit' | 'integration' | 'contract';
  outputDir: string;
  testFramework?: 'jest' | 'vitest' | 'mocha';
}

export interface GeneratedTest {
  filePath: string;
  content: string;
  targetModule: string;
}

export class TestGenerator {
  private openai: OpenAI;
  private testFramework: string;

  constructor(apiKey: string, testFramework: string = 'jest') {
    this.openai = new OpenAI({ apiKey });
    this.testFramework = testFramework;
  }

  async generateFunctionTests(
    func: FunctionSignature,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string> {
    const prompt = this.buildFunctionTestPrompt(func, modulePath, options.type);

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an expert software testing engineer. Generate comprehensive ${options.type} tests using ${this.testFramework}. Return ONLY the test code, no explanations or markdown formatting.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const testCode = response.choices[0]?.message?.content || '';
      return this.cleanTestCode(testCode);
    } catch (error) {
      console.error(`Error generating tests for function ${func.name}:`, error);
      throw error;
    }
  }

  async generateClassTests(
    classInfo: ClassInfo,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string> {
    const prompt = this.buildClassTestPrompt(classInfo, modulePath, options.type);

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an expert software testing engineer. Generate comprehensive ${options.type} tests using ${this.testFramework}. Return ONLY the test code, no explanations or markdown formatting.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 3000,
      });

      const testCode = response.choices[0]?.message?.content || '';
      return this.cleanTestCode(testCode);
    } catch (error) {
      console.error(`Error generating tests for class ${classInfo.name}:`, error);
      throw error;
    }
  }

  async generateContractTests(
    apiSpec: any,
    options: TestGenerationOptions
  ): Promise<string> {
    const prompt = this.buildContractTestPrompt(apiSpec);

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an expert API testing engineer. Generate contract tests using ${this.testFramework} and supertest. Return ONLY the test code, no explanations or markdown formatting.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 3000,
      });

      const testCode = response.choices[0]?.message?.content || '';
      return this.cleanTestCode(testCode);
    } catch (error) {
      console.error('Error generating contract tests:', error);
      throw error;
    }
  }

  private buildFunctionTestPrompt(
    func: FunctionSignature,
    modulePath: string,
    testType: string
  ): string {
    return `
Generate ${testType} tests for this TypeScript function:

Module: ${modulePath}
Function Name: ${func.name}
Parameters: ${JSON.stringify(func.parameters, null, 2)}
Return Type: ${func.returnType}
Is Async: ${func.isAsync}
${func.documentation ? `Documentation: ${func.documentation}` : ''}

Source Code:
\`\`\`typescript
${func.sourceCode}
\`\`\`

Generate comprehensive tests covering:
1. Happy path scenarios
2. Edge cases
3. Error handling
4. Type validation (if applicable)

Use ${this.testFramework} syntax and include necessary imports.
`;
  }

  private buildClassTestPrompt(
    classInfo: ClassInfo,
    modulePath: string,
    testType: string
  ): string {
    const methodsList = classInfo.methods
      .map(
        (m) =>
          `  - ${m.name}(${m.parameters.map((p) => `${p.name}: ${p.type}`).join(', ')}): ${m.returnType}`
      )
      .join('\n');

    return `
Generate ${testType} tests for this TypeScript class:

Module: ${modulePath}
Class Name: ${classInfo.name}
${classInfo.documentation ? `Documentation: ${classInfo.documentation}` : ''}

Public Methods:
${methodsList}

Generate comprehensive tests covering:
1. Constructor and initialization
2. Each public method (happy path, edge cases, errors)
3. State management and side effects
4. Method interactions

Use ${this.testFramework} syntax and include necessary imports.
Include proper setup/teardown in beforeEach/afterEach if needed.
`;
  }

  private buildContractTestPrompt(apiSpec: any): string {
    return `
Generate contract tests for this API specification:

${JSON.stringify(apiSpec, null, 2)}

Generate tests that verify:
1. Response status codes
2. Response schema/structure
3. Required fields presence
4. Data types
5. Error responses

Use ${this.testFramework} and supertest for HTTP testing.
`;
  }

  private cleanTestCode(code: string): string {
    // Remove markdown code blocks if present
    let cleaned = code.replace(/```typescript\n?/g, '').replace(/```javascript\n?/g, '').replace(/```\n?/g, '');

    // Ensure proper formatting
    cleaned = cleaned.trim();

    return cleaned;
  }

  async saveTests(tests: GeneratedTest[], outputDir: string): Promise<void> {
    await fs.mkdir(outputDir, { recursive: true });

    for (const test of tests) {
      const fullPath = path.join(outputDir, test.filePath);
      const dir = path.dirname(fullPath);

      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(fullPath, test.content, 'utf-8');
    }
  }

  async generateTestPlan(
    func: FunctionSignature | ClassInfo,
    testType: string
  ): Promise<string> {
    const isFunction = 'parameters' in func;
    const name = func.name;

    const prompt = `
Create a test plan for this ${isFunction ? 'function' : 'class'}: ${name}

Test Type: ${testType}

Provide a bullet-point list of test scenarios to cover.
Be specific and comprehensive.
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are an expert QA engineer. Create detailed test plans.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      console.error('Error generating test plan:', error);
      throw error;
    }
  }
}
