import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('disputes')
export class Dispute {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'order_id',
    type: 'uuid',
    unique: true,
  })
  orderId!: string;

  @Column({
    name: 'reason',
    type: 'varchar',
    length: 500,
  })
  reason!: string;

  @Column({
    name: 'status',
    type: 'varchar',
    length: 16,
  })
  status!: string;

  @Column({
    name: 'resolution',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  resolution!: string | null;

  @Column({
    name: 'resolved_by',
    type: 'uuid',
    nullable: true,
  })
  resolvedBy!: string | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;
}