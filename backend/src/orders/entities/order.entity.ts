import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum OrderStatus {
  REQUESTED = 'REQUESTED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  PROCESSING = 'PROCESSING',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  COMPLETED = 'COMPLETED',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_number', length: 40, unique: true })
  orderNumber!: string;

  @Column({ name: 'buyer_id', type: 'uuid' })
  buyerId!: string;

  @Column({ name: 'farmer_id', type: 'uuid' })
  farmerId!: string;

  @Column({
    type: 'varchar',
    length: 24,
    default: OrderStatus.REQUESTED,
  })
  status!: OrderStatus;

  @Column({
    name: 'requested_delivery_date',
    type: 'date',
  })
  requestedDeliveryDate!: string;

  @Column({ name: 'delivery_address', length: 300 })
  deliveryAddress!: string;

  // PostgreSQL NUMERIC is returned as a string
  // to preserve exact decimals.
  @Column({
    name: 'total_amount',
    type: 'numeric',
    precision: 22,
    scale: 2,
  })
  totalAmount!: string;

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