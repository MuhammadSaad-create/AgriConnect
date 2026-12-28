import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateDisputes1798900000000
  implements MigrationInterface {

  async up(q: QueryRunner): Promise<void> {

    // Create Disputes Table
    await q.query(`
      CREATE TABLE public.disputes (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

        order_id uuid NOT NULL UNIQUE
          REFERENCES public.orders(id),

        reason varchar(500) NOT NULL,

        status varchar(16) NOT NULL
          CHECK (status IN (
            'OPEN',
            'RESOLVED'
          )),

        resolution varchar(500),

        resolved_by uuid
          REFERENCES public.users(id),

        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(q: QueryRunner): Promise<void> {

    // Lock the disputes table before rollback
    await q.query(`
      LOCK TABLE public.disputes
      IN ACCESS EXCLUSIVE MODE
    `);

    // Protect existing dispute records
    if (
      (await q.query(
        'SELECT 1 FROM public.disputes LIMIT 1'
      )).length
    ) {
      throw new Error(
        'Rollback stopped to protect dispute records'
      );
    }

    // Remove the table if empty
    await q.query(`
      DROP TABLE public.disputes
    `);
  }
}