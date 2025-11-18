import { FunctionSignature, ClassInfo } from '../../analyzer/types.js';
import { GeneratedTest, TestGenerationOptions } from '../../generator/test-generator.js';

/**
 * Interface for test generators that create test code.
 * Implementations can use different approaches (AI, templates, rules-based).
 */
export interface ITestGenerator {
  /**
   * The generator's unique identifier
   */
  readonly name: string;

  /**
   * Generate tests for a function
   */
  generateFunctionTests(
    func: FunctionSignature,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string>;

  /**
   * Generate tests for a class
   */
  generateClassTests(
    classInfo: ClassInfo,
    modulePath: string,
    options: TestGenerationOptions
  ): Promise<string>;

  /**
   * Optional: Generate a test plan before actual test generation
   */
  generateTestPlan?(
    entity: FunctionSignature | ClassInfo,
    testType: string
  ): Promise<string>;

  /**
   * Optional: Validate generator configuration
   */
  validateConfig?(): Promise<boolean>;
}
