import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateOrders1798500000000
  implements MigrationInterface {

  async up(q: QueryRunner): Promise<void> {

    // Buyer Profiles Table
    await q.query(`
      CREATE TABLE public.buyer_profiles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL UNIQUE
          REFERENCES public.users(id),
        organization_name varchar(150) NOT NULL,
        buyer_type varchar(30) NOT NULL
          CHECK (buyer_type IN (
            'INDIVIDUAL',
            'RETAILER',
            'WHOLESALER',
            'RESTAURANT',
            'OTHER'
          )),
        location varchar(200) NOT NULL,
        contact varchar(20) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    // Orders Table
    await q.query(`
      CREATE TABLE public.orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_number varchar(40) NOT NULL UNIQUE,
        buyer_id uuid NOT NULL
          REFERENCES public.buyer_profiles(id),
        farmer_id uuid NOT NULL
          REFERENCES public.farmer_profiles(id),
        status varchar(24) NOT NULL DEFAULT 'REQUESTED'
          CHECK (status IN (
            'REQUESTED',
            'ACCEPTED',
            'REJECTED',
            'CANCELLED',
            'PROCESSING',
            'READY_FOR_PICKUP',
            'IN_TRANSIT',
            'DELIVERED',
            'COMPLETED'
          )),
        requested_delivery_date date NOT NULL,
        delivery_address varchar(300) NOT NULL,
        total_amount numeric(22,2) NOT NULL
          CHECK (total_amount >= 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    // Order Items Table
    await q.query(`
      CREATE TABLE public.order_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL
          REFERENCES public.orders(id),
        crop_listing_id uuid NOT NULL
          REFERENCES public.crop_listings(id),
        title varchar(150) NOT NULL,
        unit varchar(20) NOT NULL,
        quality_grade varchar(10) NOT NULL,
        quantity integer NOT NULL
          CHECK (quantity > 0),
        agreed_unit_price numeric(12,2) NOT NULL
          CHECK (agreed_unit_price >= 0),
        line_total numeric(22,2) NOT NULL
          CHECK (line_total = quantity * agreed_unit_price),
        UNIQUE(order_id, crop_listing_id)
      )
    `);

    // Order History Table
    await q.query(`
      CREATE TABLE public.order_events (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        order_id uuid NOT NULL
          REFERENCES public.orders(id),
        status varchar(24) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    // Database Indexes
    await q.query(`
      CREATE INDEX orders_buyer_date
      ON public.orders(buyer_id, created_at DESC)
    `);

    await q.query(`
      CREATE INDEX orders_farmer_date
      ON public.orders(farmer_id, created_at DESC)
    `);

    await q.query(`
      CREATE INDEX order_events_history
      ON public.order_events(order_id, id)
    `);

    await q.query(`
      CREATE INDEX order_items_listing
      ON public.order_items(crop_listing_id)
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      LOCK TABLE public.buyer_profiles,
      public.orders IN ACCESS EXCLUSIVE MODE
    `);

    const rows = await q.query(`
      SELECT 1 FROM public.buyer_profiles LIMIT 1
    `);

    if (rows.length) {
      throw new Error(
        'Rollback stopped to protect buyer and order data'
      );
    }

    await q.query('DROP TABLE public.order_events');
    await q.query('DROP TABLE public.order_items');
    await q.query('DROP TABLE public.orders');
    await q.query('DROP TABLE public.buyer_profiles');
  }
}