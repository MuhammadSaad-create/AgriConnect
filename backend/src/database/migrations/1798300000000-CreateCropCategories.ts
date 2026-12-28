import type {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateCropCategories1798300000000
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE public.crop_categories (
        id UUID PRIMARY KEY
          DEFAULT gen_random_uuid(),

        name VARCHAR(100) NOT NULL,

        description TEXT,

        active BOOLEAN NOT NULL DEFAULT TRUE,

        created_at TIMESTAMPTZ
          NOT NULL DEFAULT NOW(),

        updated_at TIMESTAMPTZ
          NOT NULL DEFAULT NOW(),

        CONSTRAINT "CHK_crop_category_name"
          CHECK (char_length(trim(name)) >= 2)
      )
    `);

    // Prevent duplicate category names
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_crop_category_name"
      ON public.crop_categories (LOWER(TRIM(name)))
    `);

    // Support category availability filtering
    await queryRunner.query(`
      CREATE INDEX "IDX_crop_category_active"
      ON public.crop_categories (active)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      LOCK TABLE public.crop_categories
      IN ACCESS EXCLUSIVE MODE
    `);

    const records = await queryRunner.query(`
      SELECT 1 FROM public.crop_categories LIMIT 1
    `);

    if (records.length > 0) {
      throw new Error(
        'Rollback stopped because categories exist',
      );
    }

    await queryRunner.query(`
      DROP TABLE public.crop_categories
    `);
  }
}