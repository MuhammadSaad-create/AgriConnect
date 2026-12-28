import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('deliveries')
export class Delivery {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'order_id',
    type: 'uuid',
    unique: true,
  })
  orderId!: string;

  @Column({
    name: 'booking_id',
    type: 'uuid',
    unique: true,
  })
  bookingId!: string;

  @Column({
    name: 'evidence',
    type: 'varchar',
    length: 180,
  })
  evidence!: string;

  @Column({
    name: 'confirmed_at',
    type: 'timestamptz',
    nullable: true,
  })
  confirmedAt!: Date | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;
}