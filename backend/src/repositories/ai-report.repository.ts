import type { AiReport, Prisma, PrismaClient } from '@prisma/client';

export type AiReportRecord = AiReport;

export class AiReportRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: {
    userProfileId: string;
    patientId: string;
    patientName: string;
    provider: string;
    summary: string;
    riskFactors: string[];
    recommendations: string[];
    disclaimer: string;
    healthScore: number;
    patientSnapshot: unknown;
  }): Promise<AiReportRecord> {
    return this.prisma.aiReport.create({
      data: {
        userProfileId: input.userProfileId,
        patientId: input.patientId,
        patientName: input.patientName,
        provider: input.provider,
        summary: input.summary,
        riskFactors: input.riskFactors,
        recommendations: input.recommendations,
        disclaimer: input.disclaimer,
        healthScore: input.healthScore,
        patientSnapshot: input.patientSnapshot as Prisma.InputJsonValue,
      },
    });
  }

  async findManyByUserProfileId(userProfileId: string): Promise<AiReportRecord[]> {
    return this.prisma.aiReport.findMany({
      where: { userProfileId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string): Promise<AiReportRecord | null> {
    return this.prisma.aiReport.findUnique({
      where: { id },
    });
  }
}