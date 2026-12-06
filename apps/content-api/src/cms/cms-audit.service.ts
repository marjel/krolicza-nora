import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

export interface AuditLogInput {
  actorUserId?: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}

@Injectable()
export class CmsAuditService {
  private readonly logger = new Logger('CmsAudit');

  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditLogInput): Promise<void> {
    if (!process.env.DATABASE_URL) return;
    try {
      await this.prisma.cmsAuditLog.create({
        data: {
          actorUserId: input.actorUserId?.slice(0, 64) ?? null,
          actorName: (input.actorName || 'system').slice(0, 120),
          action: input.action.slice(0, 80),
          entityType: input.entityType.slice(0, 64),
          entityId: input.entityId?.slice(0, 191) ?? null,
          summary: input.summary.slice(0, 512),
        },
      });
    } catch (err) {
      this.logger.warn(`Failed to write audit log: ${err instanceof Error ? err.message : 'unknown error'}`);
    }
  }

  async list(limit = 50, entityType?: string) {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const where = entityType && entityType !== 'all' ? { entityType } : {};
    return this.prisma.cmsAuditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
    });
  }
}
