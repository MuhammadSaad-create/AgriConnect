import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateMarketPrices1799000000000
  implements MigrationInterface {

  async up(q: QueryRunner): Promise<void> {

    // Create Market Prices Table
    await q.query(`
      CREATE TABLE public.market_prices (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

        category_id uuid NOT NULL
          REFERENCES public.crop_categories(id),

        crop_name varchar(150) NOT NULL,

        market_name varchar(150) NOT NULL,

        city varchar(100) NOT NULL,

        unit varchar(20) NOT NULL,

        quality_grade varchar(10) NOT NULL,

        price numeric(12,2) NOT NULL
          CHECK (price > 0),

        price_date date NOT NULL,

        source varchar(255) NOT NULL,

        created_by uuid NOT NULL
          REFERENCES public.users(id),

        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    // Index for crop name searches
    await q.query(`
      CREATE INDEX market_prices_crop_name_idx
      ON public.market_prices(crop_name)
    `);

    // Index for city-based searches
    await q.query(`
      CREATE INDEX market_prices_city_idx
      ON public.market_prices(city)
    `);

    // Index for historical price analysis
    await q.query(`
      CREATE INDEX market_prices_date_idx
      ON public.market_prices(price_date DESC)
    `);

    // Combined index for price comparisons
    await q.query(`
      CREATE INDEX market_prices_comparison_idx
      ON public.market_prices(
        category_id,
        city,
        unit,
        quality_grade,
        price_date DESC
      )
    `);
  }

  async down(q: QueryRunner): Promise<void> {

    // Lock table before rollback
    await q.query(`
      LOCK TABLE public.market_prices
      IN ACCESS EXCLUSIVE MODE
    `);

    // Protect existing market price records
    if (
      (await q.query(
        'SELECT 1 FROM public.market_prices LIMIT 1'
      )).length
    ) {
      throw new Error(
        'Rollback stopped to protect market price records'
      );
    }

    // Remove the table if empty
    await q.query(`
      DROP TABLE public.market_prices
    `);
  }
}