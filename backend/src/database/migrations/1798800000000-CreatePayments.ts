import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePayments1798800000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id),
  amount numeric(22,2) NOT NULL CHECK (amount >= 0),
  reference varchar(64) NOT NULL UNIQUE,
  method varchar(20) NOT NULL CHECK (method IN ('CASH','BANK_RECORD')),
  status varchar(20) NOT NULL CHECK (status IN ('REPORTED','CONFIRMED')),
  created_at timestamptz NOT NULL DEFAULT now()
)
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('LOCK TABLE public.payments IN ACCESS EXCLUSIVE MODE');
    if ((await q.query('SELECT 1 FROM public.payments LIMIT 1')).length) {
      throw new Error('Rollback stopped to protect payments records');
    }
    await q.query('DROP TABLE public.payments');
  }
}
