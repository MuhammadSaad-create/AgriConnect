import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit-logs/audit.module.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { User } from '../users/entities/user.entity.js';
import { CropCategory } from '../crop-categories/entities/crop-category.entity.js';
import { FarmerProfile } from '../crop-listings/entities/farmer-profile.entity.js';
import { CropListing } from '../crop-listings/entities/crop-listing.entity.js';
import { BuyerProfile } from './entities/buyer-profile.entity.js';
import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';
import { BuyersService } from './buyers.service.js';
import { OrdersService } from './orders.service.js';
import { OrdersController } from './orders.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BuyerProfile, Order, OrderItem, CropListing, FarmerProfile, CropCategory, User,
    ]),
    AuditModule,
  ],
  controllers: [OrdersController],
  providers: [BuyersService, OrdersService, RolesGuard],
  exports: [OrdersService, TypeOrmModule],
})
export class OrdersModule {}
