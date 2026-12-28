import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

import {
  DriverProfile,
} from './entities/driver-profiles.entity.js';

import {
  Booking,
} from './entities/transport-bookings.entity.js';

import {
  TransportController,
} from './transport.controller.js';

import {
  TransportService,
} from './transport.service.js';

@Module({
  imports: [
    AuditModule,

    TypeOrmModule.forFeature([
      DriverProfile,
      Booking,
    ]),
  ],

  controllers: [
    TransportController,
  ],

  providers: [
    TransportService,
    RolesGuard,
  ],
})
export class TransportModule {}