import { prisma } from '../db/client.js';

export class AnalysisRuleService {
  async createRule(data: {
    projectId?: string;
    name: string;
    description?: string;
    ruleType: string;
    config: Record<string, any>;
    isActive?: boolean;
    priority?: number;
  }) {
    return prisma.analysisRule.create({
      data: {
        ...data,
        config: JSON.stringify(data.config),
      },
    });
  }

  async getRule(id: string) {
    const rule = await prisma.analysisRule.findUnique({
      where: { id },
      include: {
        project: true,
      },
    });

    if (rule) {
      return {
        ...rule,
        config: JSON.parse(rule.config),
      };
    }

    return null;
  }

  async listRules(filters?: {
    projectId?: string;
    ruleType?: string;
    isActive?: boolean;
  }) {
    const rules = await prisma.analysisRule.findMany({
      where: filters,
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { priority: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    return rules.map(r => ({
      ...r,
      config: JSON.parse(r.config),
    }));
  }

  async updateRule(id: string, data: {
    name?: string;
    description?: string;
    ruleType?: string;
    config?: Record<string, any>;
    isActive?: boolean;
    priority?: number;
  }) {
    return prisma.analysisRule.update({
      where: { id },
      data: {
        ...data,
        config: data.config ? JSON.stringify(data.config) : undefined,
      },
    });
  }

  async deleteRule(id: string) {
    return prisma.analysisRule.delete({
      where: { id },
    });
  }

  async getActiveRulesForProject(projectId: string) {
    const rules = await prisma.analysisRule.findMany({
      where: {
        OR: [
          { projectId },
          { projectId: null }, // global rules
        ],
        isActive: true,
      },
      orderBy: [
        { priority: 'asc' },
      ],
    });

    return rules.map(r => ({
      ...r,
      config: JSON.parse(r.config),
    }));
  }
}
