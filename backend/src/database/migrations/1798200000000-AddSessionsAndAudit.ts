import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class AddSessionsAndAudit1798200000000
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    // Add session version
    await queryRunner.query(`
      ALTER TABLE public.users
      ADD COLUMN session_version INTEGER
      NOT NULL DEFAULT 0
    `);

    // Create audit logs table
    await queryRunner.query(`
      CREATE TABLE public.audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        actor_id UUID NOT NULL
          REFERENCES public.users(id),

        action VARCHAR(30) NOT NULL,

        entity_name VARCHAR(80) NOT NULL,

        record_id UUID NOT NULL,

        summary TEXT NOT NULL,

        created_at TIMESTAMPTZ
          NOT NULL DEFAULT NOW()
      )
    `);

    // Index for actor-based searching
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_actor"
      ON public.audit_logs (actor_id)
    `);

    // Index for record-based searching
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_record"
      ON public.audit_logs (entity_name, record_id)
    `);

    // Index for recent activities
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_created"
      ON public.audit_logs (created_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      LOCK TABLE public.audit_logs IN ACCESS EXCLUSIVE MODE
    `);

    const records = await queryRunner.query(`
      SELECT 1 FROM public.audit_logs LIMIT 1
    `);

    if (records.length > 0) {
      throw new Error(
        'Rollback stopped because audit records exist',
      );
    }

    await queryRunner.query(`
      DROP TABLE public.audit_logs
    `);

    await queryRunner.query(`
      ALTER TABLE public.users
      DROP COLUMN session_version
    `);
  }
}