import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('market_prices')
export class MarketPrice {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'category_id',
    type: 'uuid',
  })
  categoryId!: string;

  @Column({
    name: 'crop_name',
    type: 'varchar',
    length: 150,
  })
  cropName!: string;

  @Column({
    name: 'market_name',
    type: 'varchar',
    length: 150,
  })
  marketName!: string;

  @Column({
    name: 'city',
    type: 'varchar',
    length: 100,
  })
  city!: string;

  @Column({
    name: 'unit',
    type: 'varchar',
    length: 20,
  })
  unit!: string;

  @Column({
    name: 'quality_grade',
    type: 'varchar',
    length: 10,
  })
  qualityGrade!: string;

  @Column({
    name: 'price',
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  price!: string;

  @Column({
    name: 'price_date',
    type: 'date',
  })
  priceDate!: string;

  @Column({
    name: 'source',
    type: 'varchar',
    length: 255,
  })
  source!: string;

  @Column({
    name: 'created_by',
    type: 'uuid',
  })
  createdBy!: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;
}