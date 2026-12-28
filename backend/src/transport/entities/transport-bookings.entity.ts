import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('transport_bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'order_id',
    type: 'uuid',
    unique: true,
  })
  orderId!: string;

  @Column({
    name: 'pickup',
    type: 'varchar',
    length: 240,
  })
  pickup!: string;

  @Column({
    name: 'region',
    type: 'varchar',
    length: 80,
  })
  region!: string;

  @Column({
    name: 'weight_kg',
    type: 'integer',
  })
  weightKg!: number;

  @Column({
    name: 'driver_id',
    type: 'uuid',
    nullable: true,
  })
  driverId!: string | null;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 20,
  })
  status!: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;
}