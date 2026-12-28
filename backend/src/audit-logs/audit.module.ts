import { Module } from '@nestjs/common';

import { AuditController } from './audit.controller.js';

import { AuditService } from './audit.service.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

@Module({
  controllers: [
    AuditController,
  ],

  providers: [
    AuditService,
    RolesGuard,
  ],

  exports: [
    AuditService,
  ],
})
export class AuditModule {}