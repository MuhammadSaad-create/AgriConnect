import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import { PassportModule } from '@nestjs/passport';

import { UsersService } from './users.service.js';

import { UsersController } from './users.controller.js';

import { User } from './entities/user.entity.js';

import { JwtStrategy } from '../auth/jwt.strategy.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

@Module({
  imports: [
  TypeOrmModule.forFeature([User]),

  PassportModule.register({
    defaultStrategy: 'jwt',
  }),

  AuditModule,
],

  controllers: [
    UsersController,
  ],

  providers: [
    UsersService,
    JwtStrategy,
    RolesGuard,
  ],

  exports: [
    UsersService,
  ],
})
export class UsersModule {}