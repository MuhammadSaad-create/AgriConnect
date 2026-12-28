import { Injectable } from '@nestjs/common';

import { DataSource } from 'typeorm';

import type { EntityManager } from 'typeorm';

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGOUT';

@Injectable()
export class AuditService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  // Record a successful operation
  async record(
    manager: EntityManager,
    actorId: string,
    action: AuditAction,
    entityName: string,
    recordId: string,
    summary: string,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
       (
         actor_id,
         action,
         entity_name,
         record_id,
         summary
       )
       VALUES ($1, $2, $3, $4, $5)`,

      [
        actorId,
        action,
        entityName,
        recordId,
        summary,
      ],
    );
  }

  // Retrieve activity logs
  async findAll(entity?: string, action?: string) {
    return this.dataSource.query(
      `SELECT
         a.id,
         a.actor_id,
         u.full_name AS actor_name,
         a.action,
         a.entity_name,
         a.record_id,
         a.summary,
         a.created_at

       FROM public.audit_logs a

       JOIN public.users u
         ON a.actor_id = u.id

       WHERE
         ($1::text IS NULL OR a.entity_name = $1)
         AND
         ($2::text IS NULL OR a.action = $2)

       ORDER BY a.created_at DESC

       LIMIT 100`,

      [
        entity ?? null,
        action?.toUpperCase() ?? null,
      ],
    );
  }
}