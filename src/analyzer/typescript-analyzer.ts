import { Project, SyntaxKind, FunctionDeclaration, ClassDeclaration } from 'ts-morph';
import * as path from 'path';
import {
  FunctionSignature,
  ClassInfo,
  MethodInfo,
  PropertyInfo,
  ModuleAnalysis,
  ProjectAnalysis
} from './types.js';

export class TypeScriptAnalyzer {
  private project: Project;

  constructor(tsConfigPath?: string) {
    this.project = new Project({
      tsConfigFilePath: tsConfigPath,
      skipAddingFilesFromTsConfig: !tsConfigPath,
    });
  }

  addSourceFiles(pattern: string | string[]): void {
    this.project.addSourceFilesAtPaths(pattern);
  }

  analyzeProject(): ProjectAnalysis {
    const modules: ModuleAnalysis[] = [];
    const sourceFiles = this.project.getSourceFiles();

    for (const sourceFile of sourceFiles) {
      const filePath = sourceFile.getFilePath();

      // Skip node_modules and test files for now
      if (filePath.includes('node_modules') || filePath.includes('.test.') || filePath.includes('.spec.')) {
        continue;
      }

      const functions = this.extractFunctions(sourceFile);
      const classes = this.extractClasses(sourceFile);

      if (functions.length > 0 || classes.length > 0) {
        modules.push({
          filePath: path.relative(process.cwd(), filePath),
          functions,
          classes,
        });
      }
    }

    return {
      language: 'typescript',
      modules,
      analyzedAt: new Date(),
    };
  }

  private extractFunctions(sourceFile: any): FunctionSignature[] {
    const functions: FunctionSignature[] = [];

    // Get function declarations
    const functionDeclarations = sourceFile.getFunctions();

    for (const func of functionDeclarations) {
      const isExported = func.isExported();

      if (!isExported) continue; // Only analyze exported functions

      const name = func.getName() || 'anonymous';
      const parameters = func.getParameters().map((param: any) => ({
        name: param.getName(),
        type: param.getType().getText(),
      }));

      const returnType = func.getReturnType().getText();
      const isAsync = func.isAsync();
      const documentation = func.getJsDocs().map((doc: any) => doc.getDescription()).join('\n');

      functions.push({
        name,
        parameters,
        returnType,
        isAsync,
        isExported,
        documentation: documentation || undefined,
        sourceCode: func.getText(),
      });
    }

    // Also get arrow functions that are exported
    const variableStatements = sourceFile.getVariableStatements();
    for (const statement of variableStatements) {
      if (!statement.isExported()) continue;

      const declarations = statement.getDeclarations();
      for (const declaration of declarations) {
        const initializer = declaration.getInitializer();
        if (initializer && (initializer.getKind() === SyntaxKind.ArrowFunction || initializer.getKind() === SyntaxKind.FunctionExpression)) {
          const name = declaration.getName();
          const arrowFunc = initializer as any;

          const parameters = arrowFunc.getParameters().map((param: any) => ({
            name: param.getName(),
            type: param.getType().getText(),
          }));

          const returnType = arrowFunc.getReturnType().getText();
          const isAsync = arrowFunc.isAsync();
          const documentation = declaration.getJsDocs().map((doc: any) => doc.getDescription()).join('\n');

          functions.push({
            name,
            parameters,
            returnType,
            isAsync,
            isExported: true,
            documentation: documentation || undefined,
            sourceCode: declaration.getText(),
          });
        }
      }
    }

    return functions;
  }

  private extractClasses(sourceFile: any): ClassInfo[] {
    const classes: ClassInfo[] = [];
    const classDeclarations = sourceFile.getClasses();

    for (const classDecl of classDeclarations) {
      const isExported = classDecl.isExported();

      if (!isExported) continue; // Only analyze exported classes

      const name = classDecl.getName() || 'AnonymousClass';
      const documentation = classDecl.getJsDocs().map((doc: any) => doc.getDescription()).join('\n');

      const methods = this.extractMethods(classDecl);
      const properties = this.extractProperties(classDecl);

      classes.push({
        name,
        isExported,
        methods,
        properties,
        documentation: documentation || undefined,
      });
    }

    return classes;
  }

  private extractMethods(classDecl: any): MethodInfo[] {
    const methods: MethodInfo[] = [];
    const methodDeclarations = classDecl.getMethods();

    for (const method of methodDeclarations) {
      const name = method.getName();
      const parameters = method.getParameters().map((param: any) => ({
        name: param.getName(),
        type: param.getType().getText(),
      }));

      const returnType = method.getReturnType().getText();
      const isAsync = method.isAsync();
      const isPublic = method.getScope() === undefined || method.getScope() === 'public';
      const isStatic = method.isStatic();
      const documentation = method.getJsDocs().map((doc: any) => doc.getDescription()).join('\n');

      if (isPublic) { // Only include public methods
        methods.push({
          name,
          parameters,
          returnType,
          isAsync,
          isPublic,
          isStatic,
          documentation: documentation || undefined,
          sourceCode: method.getText(),
        });
      }
    }

    return methods;
  }

  private extractProperties(classDecl: any): PropertyInfo[] {
    const properties: PropertyInfo[] = [];
    const propertyDeclarations = classDecl.getProperties();

    for (const prop of propertyDeclarations) {
      const name = prop.getName();
      const type = prop.getType().getText();
      const isPublic = prop.getScope() === undefined || prop.getScope() === 'public';
      const isStatic = prop.isStatic();
      const documentation = prop.getJsDocs().map((doc: any) => doc.getDescription()).join('\n');

      if (isPublic) { // Only include public properties
        properties.push({
          name,
          type,
          isPublic,
          isStatic,
          documentation: documentation || undefined,
        });
      }
    }

    return properties;
  }
}
