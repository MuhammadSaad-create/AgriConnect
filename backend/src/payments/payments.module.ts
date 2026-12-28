import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

import {
  Payment,
} from './entities/payments.entity.js';

import {
  PaymentsController,
} from './payments.controller.js';

import {
  PaymentsService,
} from './payments.service.js';

@Module({
  imports: [
    AuditModule,

    TypeOrmModule.forFeature([
      Payment,
    ]),
  ],

  controllers: [
    PaymentsController,
  ],

  providers: [
    PaymentsService,
    RolesGuard,
  ],
})
export class PaymentsModule {}