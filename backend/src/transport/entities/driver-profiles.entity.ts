import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('driver_profiles')
export class DriverProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    name: 'user_id',
    type: 'uuid',
    unique: true,
  })
  userId!: string;

  @Column({
    name: 'vehicle',
    type: 'varchar',
    length: 60,
  })
  vehicle!: string;

  @Column({
    name: 'registration',
    type: 'varchar',
    unique: true,
    length: 30,
  })
  registration!: string;

  @Column({
    name: 'capacity_kg',
    type: 'integer',
  })
  capacityKg!: number;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;
}