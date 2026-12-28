import type { MigrationInterface, QueryRunner } from 'typeorm';

// A fixed snapshot of the initial schema. Change it later through new migrations.
export class CreateUsers1798190000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE public.user_role_enum AS ENUM
        ('ADMIN', 'FARMER', 'BUYER', 'TRANSPORTER')
    `);
    await queryRunner.query(`
      CREATE TYPE public.user_status_enum AS ENUM
        ('PENDING', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'INACTIVE')
    `);
    await queryRunner.query(`
      CREATE TABLE public.users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name varchar(100) NOT NULL,
        email varchar(255) NOT NULL,
        phone_number varchar(20),
        password_hash varchar(255) NOT NULL,
        role public.user_role_enum NOT NULL,
        status public.user_status_enum NOT NULL DEFAULT 'PENDING',
        city varchar(100),
        address text,
        verified_at timestamptz,
        last_login_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz
      )
    `);
    await queryRunner.query('CREATE UNIQUE INDEX "UQ_users_email" ON public.users (email)');
    await queryRunner.query('CREATE INDEX "IDX_users_role" ON public.users (role)');
    await queryRunner.query('CREATE INDEX "IDX_users_status" ON public.users (status)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // This initial migration should only be reversed on an empty database.
    await queryRunner.query('LOCK TABLE public.users IN ACCESS EXCLUSIVE MODE');
    const rows = await queryRunner.query('SELECT 1 FROM public.users LIMIT 1');
    if (rows.length > 0) throw new Error('Rollback stopped because users exist');
    await queryRunner.query('DROP TABLE public.users');
    await queryRunner.query('DROP TYPE public.user_status_enum');
    await queryRunner.query('DROP TYPE public.user_role_enum');
  }
}
