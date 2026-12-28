import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateTransport1798600000000
  implements MigrationInterface {

  async up(q: QueryRunner): Promise<void> {

    // Create Driver Profiles Table
    await q.query(`
      CREATE TABLE public.driver_profiles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

        user_id uuid NOT NULL UNIQUE
          REFERENCES public.users(id),

        vehicle varchar(60) NOT NULL,

        registration varchar(30) NOT NULL UNIQUE,

        capacity_kg integer NOT NULL
          CHECK (capacity_kg > 0),

        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    // Create Transport Bookings Table
    await q.query(`
      CREATE TABLE public.transport_bookings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

        order_id uuid NOT NULL UNIQUE
          REFERENCES public.orders(id),

        pickup varchar(240) NOT NULL,

        region varchar(80) NOT NULL,

        weight_kg integer NOT NULL
          CHECK (weight_kg > 0),

        driver_id uuid
          REFERENCES public.driver_profiles(id),

        status varchar(20) NOT NULL
          CHECK (status IN (
            'OPEN',
            'ASSIGNED',
            'IN_TRANSIT',
            'DELIVERED'
          )),

        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(q: QueryRunner): Promise<void> {

    // Protect existing transportation bookings
    await q.query(`
      LOCK TABLE public.transport_bookings
      IN ACCESS EXCLUSIVE MODE
    `);

    if (
      (await q.query(
        'SELECT 1 FROM public.transport_bookings LIMIT 1'
      )).length
    ) {
      throw new Error(
        'Rollback stopped to protect transport_bookings records'
      );
    }

    await q.query(`
      DROP TABLE public.transport_bookings
    `);

    // Protect existing driver profiles
    await q.query(`
      LOCK TABLE public.driver_profiles
      IN ACCESS EXCLUSIVE MODE
    `);

    if (
      (await q.query(
        'SELECT 1 FROM public.driver_profiles LIMIT 1'
      )).length
    ) {
      throw new Error(
        'Rollback stopped to protect driver_profiles records'
      );
    }

    await q.query(`
      DROP TABLE public.driver_profiles
    `);
  }
}