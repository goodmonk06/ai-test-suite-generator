import { ProjectAnalysis } from '../../analyzer/types.js';

/**
 * Interface for code analyzers that extract information from source code.
 * Implementations can support different programming languages.
 */
export interface ICodeAnalyzer {
  /**
   * The programming language this analyzer supports
   */
  readonly language: string;

  /**
   * Add source files to be analyzed
   * @param pattern - Glob pattern for files to analyze
   */
  addSourceFiles(pattern: string | string[]): void;

  /**
   * Analyze the project and extract functions, classes, etc.
   * @returns Analysis results containing extracted entities
   */
  analyzeProject(): Promise<ProjectAnalysis> | ProjectAnalysis;

  /**
   * Optional: Validate that the analyzer can process the given files
   */
  canAnalyze?(files: string[]): boolean;
}
