import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('buyer_profiles')
export class BuyerProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId!: string;

  @Column({ name: 'organization_name', length: 150 })
  organizationName!: string;

  @Column({ name: 'buyer_type', length: 30 })
  buyerType!: string;

  @Column({ length: 200 })
  location!: string;

  @Column({ length: 20 })
  contact!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}