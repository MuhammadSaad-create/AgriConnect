import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateDelivery1798700000000
  implements MigrationInterface {

  async up(q: QueryRunner): Promise<void> {

    // Create Deliveries Table
    await q.query(`
      CREATE TABLE public.deliveries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

        order_id uuid NOT NULL UNIQUE
          REFERENCES public.orders(id),

        booking_id uuid NOT NULL UNIQUE
          REFERENCES public.transport_bookings(id),

        evidence varchar(180) NOT NULL,

        confirmed_at timestamptz,

        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(q: QueryRunner): Promise<void> {

    // Lock the table before rollback
    await q.query(`
      LOCK TABLE public.deliveries
      IN ACCESS EXCLUSIVE MODE
    `);

    // Protect existing delivery records
    if (
      (await q.query(
        'SELECT 1 FROM public.deliveries LIMIT 1'
      )).length
    ) {
      throw new Error(
        'Rollback stopped to protect deliveries records'
      );
    }

    // Remove the table if empty
    await q.query(`
      DROP TABLE public.deliveries
    `);
  }
}