import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

import {
  Dispute,
} from './entities/disputes.entity.js';

import {
  DisputesController,
} from './disputes.controller.js';

import {
  DisputesService,
} from './disputes.service.js';

@Module({
  imports: [
    AuditModule,

    TypeOrmModule.forFeature([
      Dispute,
    ]),
  ],

  controllers: [
    DisputesController,
  ],

  providers: [
    DisputesService,
    RolesGuard,
  ],
})
export class DisputesModule {}