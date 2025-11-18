export interface FunctionSignature {
  name: string;
  parameters: {
    name: string;
    type: string;
  }[];
  returnType: string;
  isAsync: boolean;
  isExported: boolean;
  documentation?: string;
  sourceCode: string;
}

export interface ClassInfo {
  name: string;
  isExported: boolean;
  methods: MethodInfo[];
  properties: PropertyInfo[];
  documentation?: string;
}

export interface MethodInfo {
  name: string;
  parameters: {
    name: string;
    type: string;
  }[];
  returnType: string;
  isAsync: boolean;
  isPublic: boolean;
  isStatic: boolean;
  documentation?: string;
  sourceCode: string;
}

export interface PropertyInfo {
  name: string;
  type: string;
  isPublic: boolean;
  isStatic: boolean;
  documentation?: string;
}

export interface ModuleAnalysis {
  filePath: string;
  functions: FunctionSignature[];
  classes: ClassInfo[];
}

export interface ProjectAnalysis {
  language: string;
  modules: ModuleAnalysis[];
  analyzedAt: Date;
}
