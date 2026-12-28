import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @Column({ name: 'crop_listing_id', type: 'uuid' })
  cropListingId!: string;

  // Save the agreed terms even if the farmer
  // edits the listing later.
  @Column({ length: 150 })
  title!: string;

  @Column({ length: 20 })
  unit!: string;

  @Column({ name: 'quality_grade', length: 10 })
  qualityGrade!: string;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({
    name: 'agreed_unit_price',
    type: 'numeric',
    precision: 12,
    scale: 2,
  })
  agreedUnitPrice!: string;

  @Column({
    name: 'line_total',
    type: 'numeric',
    precision: 22,
    scale: 2,
  })
  lineTotal!: string;
}