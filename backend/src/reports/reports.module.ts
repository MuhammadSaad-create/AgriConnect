import { Module } from '@nestjs/common';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  ReportsController,
} from './reports.controller.js';

import {
  ReportsService,
} from './reports.service.js';

@Module({
  controllers: [
    ReportsController,
  ],

  providers: [
    ReportsService,
    RolesGuard,
  ],
})
export class ReportsModule {}