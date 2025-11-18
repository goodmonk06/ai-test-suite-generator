/**
 * Interface for storage adapters that handle generated test files.
 * Implementations can store tests in different locations (filesystem, S3, GitHub, etc.).
 */
export interface IStorageAdapter {
  /**
   * The storage adapter's unique identifier
   */
  readonly name: string;

  /**
   * Save generated test content to storage
   * @param path - Relative path for the test file
   * @param content - Test file content
   * @returns Full path or URL where the file was saved
   */
  save(path: string, content: string): Promise<string>;

  /**
   * Read test content from storage
   * @param path - Path to the test file
   * @returns Test file content
   */
  read(path: string): Promise<string>;

  /**
   * Delete test file from storage
   * @param path - Path to the test file
   */
  delete(path: string): Promise<void>;

  /**
   * Check if a test file exists
   * @param path - Path to check
   */
  exists(path: string): Promise<boolean>;

  /**
   * List all test files in a directory
   * @param directory - Directory path
   */
  list(directory: string): Promise<string[]>;
}
