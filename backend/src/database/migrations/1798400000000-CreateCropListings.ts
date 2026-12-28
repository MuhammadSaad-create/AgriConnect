import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateCropListings1798400000000
  implements MigrationInterface
{
  name = 'CreateCropListings1798400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public.farmer_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        user_id UUID NOT NULL UNIQUE
          REFERENCES public.users(id)
          ON DELETE RESTRICT,

        farm_name VARCHAR(150) NOT NULL,

        location VARCHAR(200) NOT NULL,

        contact VARCHAR(20) NOT NULL,

        verification_status VARCHAR(20)
          NOT NULL DEFAULT 'PENDING',

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        CONSTRAINT chk_farmer_verification
          CHECK (
            verification_status IN (
              'PENDING',
              'APPROVED',
              'REJECTED'
            )
          )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE public.crop_listings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

        farmer_id UUID NOT NULL
          REFERENCES public.farmer_profiles(id)
          ON DELETE RESTRICT,

        category_id UUID NOT NULL
          REFERENCES public.crop_categories(id)
          ON DELETE RESTRICT,

        title VARCHAR(150) NOT NULL,

        description TEXT NOT NULL,

        quantity_listed INTEGER NOT NULL,

        quantity_available INTEGER NOT NULL,

        unit VARCHAR(20) NOT NULL,

        price_per_unit NUMERIC(12,2) NOT NULL,

        quality_grade VARCHAR(10) NOT NULL,

        location VARCHAR(200) NOT NULL,

        harvest_date DATE,

        available_from DATE NOT NULL,

        available_until DATE NOT NULL,

        status VARCHAR(20)
          NOT NULL DEFAULT 'ACTIVE',

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        CONSTRAINT chk_listing_quantity
          CHECK (quantity_listed > 0),

        CONSTRAINT chk_available_quantity
          CHECK (
            quantity_available >= 0
            AND quantity_available <= quantity_listed
          ),

        CONSTRAINT chk_listing_price
          CHECK (price_per_unit >= 0),

        CONSTRAINT chk_listing_unit
          CHECK (
            unit IN ('KG', 'GRAM', 'TON', 'MAUND')
          ),

        CONSTRAINT chk_listing_grade
          CHECK (
            quality_grade IN ('A', 'B', 'C')
          ),

        CONSTRAINT chk_listing_status
          CHECK (
            status IN ('ACTIVE', 'INACTIVE', 'SOLD_OUT')
          ),

        CONSTRAINT chk_availability_dates
          CHECK (available_until >= available_from),

        CONSTRAINT chk_harvest_date
          CHECK (
            harvest_date IS NULL
            OR harvest_date <= available_from
          )
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_crop_farmer"
      ON public.crop_listings(farmer_id)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_crop_category"
      ON public.crop_listings(category_id)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_crop_status"
      ON public.crop_listings(status)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_crop_price"
      ON public.crop_listings(price_per_unit)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE public.crop_listings
    `);

    await queryRunner.query(`
      DROP TABLE public.farmer_profiles
    `);
  }
}