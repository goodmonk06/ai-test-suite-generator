import { prisma } from '../db/client.js';
import { ProjectAnalysis } from '../analyzer/types.js';

export class ProjectService {
  async createProject(data: {
    name: string;
    repoUrl: string;
    language: string;
  }) {
    return prisma.project.create({
      data,
    });
  }

  async getProject(id: string) {
    return prisma.project.findUnique({
      where: { id },
      include: {
        snapshots: true,
        jobs: true,
      },
    });
  }

  async listProjects() {
    return prisma.project.findMany({
      include: {
        _count: {
          select: {
            snapshots: true,
            jobs: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async updateProject(id: string, data: {
    name?: string;
    repoUrl?: string;
    language?: string;
  }) {
    return prisma.project.update({
      where: { id },
      data,
    });
  }

  async deleteProject(id: string) {
    return prisma.project.delete({
      where: { id },
    });
  }

  async createSnapshot(data: {
    projectId: string;
    refName: string;
    analysis: ProjectAnalysis;
  }) {
    return prisma.sourceSnapshot.create({
      data: {
        projectId: data.projectId,
        refName: data.refName,
        metaJson: JSON.stringify(data.analysis),
      },
    });
  }

  async getSnapshot(id: string) {
    const snapshot = await prisma.sourceSnapshot.findUnique({
      where: { id },
    });

    if (snapshot) {
      return {
        ...snapshot,
        metaJson: JSON.parse(snapshot.metaJson),
      };
    }

    return null;
  }

  async createJob(data: {
    projectId: string;
    snapshotId: string;
    type: string;
  }) {
    return prisma.testGenerationJob.create({
      data: {
        ...data,
        status: 'pending',
      },
    });
  }

  async updateJobStatus(
    id: string,
    status: string,
    resultPath?: string,
    errorMsg?: string
  ) {
    return prisma.testGenerationJob.update({
      where: { id },
      data: {
        status,
        resultPath,
        errorMsg,
        finishedAt: status === 'completed' || status === 'failed' ? new Date() : undefined,
      },
    });
  }

  async getJob(id: string) {
    return prisma.testGenerationJob.findUnique({
      where: { id },
      include: {
        project: true,
        snapshot: true,
      },
    });
  }

  async listJobs(projectId?: string) {
    return prisma.testGenerationJob.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
