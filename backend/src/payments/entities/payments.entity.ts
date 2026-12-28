import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'order_id',
    type: 'uuid',
    unique: true,
  })
  orderId!: string;

  @Column({
    name: 'amount',
    type: 'numeric',
    precision: 22,
    scale: 2,
  })
  amount!: string;

  @Column({
    name: 'reference',
    type: 'varchar',
    unique: true,
    length: 64,
  })
  reference!: string;

  @Column({
    name: 'method',
    type: 'varchar',
    length: 20,
  })
  method!: string;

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