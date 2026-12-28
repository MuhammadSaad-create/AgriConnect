// Run from AgriConnect/backend. Only empty or missing source files are populated.
const fs = require('node:fs');
const path = require('node:path');
const files = [
  ['src/common/enums/user-role.enum.ts', /enum\s+UserRole\b/, `export enum UserRole {
  ADMIN = 'ADMIN',
  FARMER = 'FARMER',
  BUYER = 'BUYER',
  TRANSPORTER = 'TRANSPORTER',
}
`],
  ['src/common/enums/user-status.enum.ts', /enum\s+UserStatus\b/, `export enum UserStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
  INACTIVE = 'INACTIVE',
}
`],
  ['src/users/entities/user.entity.ts', /class User\b/, `import {
  Entity, PrimaryGeneratedColumn, Column, Index,
  CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserRole } from '../../common/enums/user-role.enum.js';
import { UserStatus } from '../../common/enums/user-status.enum.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 100 })
  fullName!: string;

  @Index('UQ_users_email', { unique: true })
  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 20, nullable: true })
  phoneNumber!: string | null;

  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash!: string;

  @Index('IDX_users_role')
  @Column({ type: 'enum', enum: UserRole, enumName: 'user_role_enum' })
  role!: UserRole;

  @Index('IDX_users_status')
  @Column({
    type: 'enum', enum: UserStatus, enumName: 'user_status_enum',
    default: UserStatus.PENDING,
  })
  status!: UserStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city!: string | null;

  @Column({ type: 'text', nullable: true })
  address!: string | null;

  @Column({ name: 'verified_at', type: 'timestamptz', nullable: true })
  verifiedAt!: Date | null;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt!: Date | null;
}
`],
];

if (!['package.json', 'src/main.ts', 'migrate-users.cmd'].every(f => fs.existsSync(f))) {
  console.error('Run in the backend folder with migrate-users.cmd.');
  process.exit(1);
}
for (const [file, pattern, source] of files) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file,source,{flag:'wx'});
  } else {
    const current = fs.readFileSync(file,'utf8');
    if (current.trim()) {
      if (!pattern.test(current)) {
        console.error('Existing content preserved. Check the declaration in ' + file);
        process.exitCode = 1;
      } else console.log('Kept ' + file);
      continue;
    }
    fs.writeFileSync(file,source);
  }
  console.log('Restored ' + file);
}
if (!process.exitCode) console.log('Files 09-11 ready.');
