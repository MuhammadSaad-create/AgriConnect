import { Module } from '@nestjs/common';

import {
  TypeOrmModule,
} from '@nestjs/typeorm';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

import {
  CropCategory,
} from '../crop-categories/entities/crop-category.entity.js';

import {
  MarketPrice,
} from './entities/market-price.entity.js';

import {
  MarketPricesController,
} from './market-prices.controller.js';

import {
  MarketPricesService,
} from './market-prices.service.js';

@Module({
  imports: [
    AuditModule,

    TypeOrmModule.forFeature([
      MarketPrice,
      CropCategory,
    ]),
  ],

  controllers: [
    MarketPricesController,
  ],

  providers: [
    MarketPricesService,
    RolesGuard,
  ],

  exports: [
    MarketPricesService,
  ],
})
export class MarketPricesModule {}