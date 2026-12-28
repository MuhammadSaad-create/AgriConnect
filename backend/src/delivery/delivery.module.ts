import { Module } from '@nestjs/common';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit-logs/audit.module.js';
import { Delivery } from '../delivery/entities/deliveries.entity.js';
import { DeliveryController } from './delivery.controller.js';
import { DeliveryService } from './delivery.service.js';

@Module({
  imports: [AuditModule, TypeOrmModule.forFeature([Delivery])],
  controllers: [DeliveryController],
  providers: [DeliveryService, RolesGuard],
})
export class DeliveryModule {}
