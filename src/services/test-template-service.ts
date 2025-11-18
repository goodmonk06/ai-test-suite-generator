import { prisma } from '../db/client.js';

export class TestTemplateService {
  async createTemplate(data: {
    name: string;
    description?: string;
    framework: string;
    language: string;
    template: string;
    variables?: any[];
    isPublic?: boolean;
    isActive?: boolean;
  }) {
    return prisma.testTemplate.create({
      data: {
        ...data,
        variables: JSON.stringify(data.variables || []),
      },
    });
  }

  async getTemplate(id: string) {
    const template = await prisma.testTemplate.findUnique({
      where: { id },
    });

    if (template) {
      return {
        ...template,
        variables: JSON.parse(template.variables),
      };
    }

    return null;
  }

  async listTemplates(filters?: {
    framework?: string;
    language?: string;
    isPublic?: boolean;
    isActive?: boolean;
  }) {
    const templates = await prisma.testTemplate.findMany({
      where: filters,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return templates.map(t => ({
      ...t,
      variables: JSON.parse(t.variables),
    }));
  }

  async updateTemplate(id: string, data: {
    name?: string;
    description?: string;
    framework?: string;
    language?: string;
    template?: string;
    variables?: any[];
    isPublic?: boolean;
    isActive?: boolean;
  }) {
    return prisma.testTemplate.update({
      where: { id },
      data: {
        ...data,
        variables: data.variables ? JSON.stringify(data.variables) : undefined,
      },
    });
  }

  async deleteTemplate(id: string) {
    return prisma.testTemplate.delete({
      where: { id },
    });
  }

  async getTemplateUsageCount(id: string) {
    return prisma.testGenerationJob.count({
      where: { templateId: id },
    });
  }
}
