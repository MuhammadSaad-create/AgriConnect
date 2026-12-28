import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { FarmerProfile } from './farmer-profile.entity.js';

import { CropCategory } from
  '../../crop-categories/entities/crop-category.entity.js';

export enum CropUnit {
  KG = 'KG',
  GRAM = 'GRAM',
  TON = 'TON',
  MAUND = 'MAUND',
}

export enum QualityGrade {
  A = 'A',
  B = 'B',
  C = 'C',
}

export enum ListingStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SOLD_OUT = 'SOLD_OUT',
}

@Entity('crop_listings')
export class CropListing {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'farmer_id',
    type: 'uuid',
  })
  farmerId!: string;

  @ManyToOne(() => FarmerProfile, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'farmer_id' })
  farmer!: FarmerProfile;

  @Column({
    name: 'category_id',
    type: 'uuid',
  })
  categoryId!: string;

  @ManyToOne(() => CropCategory, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_id' })
  category!: CropCategory;

  @Column({ length: 150 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({
    name: 'quantity_listed',
    type: 'integer',
  })
  quantityListed!: number;

  @Column({
    name: 'quantity_available',
    type: 'integer',
  })
  quantityAvailable!: number;

  @Column({
    type: 'varchar',
    length: 20,
  })
  unit!: CropUnit;

  @Column({
    name: 'price_per_unit',
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  pricePerUnit!: string;

  @Column({
    name: 'quality_grade',
    type: 'varchar',
    length: 10,
  })
  qualityGrade!: QualityGrade;

  @Column({ length: 200 })
  location!: string;

  @Column({
    name: 'harvest_date',
    type: 'date',
    nullable: true,
  })
  harvestDate!: string | null;

  @Column({
    name: 'available_from',
    type: 'date',
  })
  availableFrom!: string;

  @Column({
    name: 'available_until',
    type: 'date',
  })
  availableUntil!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: ListingStatus.ACTIVE,
  })
  status!: ListingStatus;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt!: Date;
}