import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from
  '../audit-logs/audit.module.js';

import { RolesGuard } from
  '../common/guards/roles.guard.js';

import { CropCategory } from
  '../crop-categories/entities/crop-category.entity.js';

import { FarmerProfile } from
  './entities/farmer-profile.entity.js';

import { CropListing } from
  './entities/crop-listing.entity.js';

import { CropListingsController } from
  './crop-listings.controller.js';

import { CropListingsService } from
  './crop-listings.service.js';

import { MarketplaceController } from
  './marketplace.controller.js';

import { MarketplaceService } from
  './marketplace.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FarmerProfile,
      CropListing,
      CropCategory,
    ]),
    AuditModule,
  ],

  controllers: [
    CropListingsController,
    MarketplaceController,
  ],

  providers: [
    CropListingsService,
    MarketplaceService,
    RolesGuard,
  ],

  exports: [
    CropListingsService,
    MarketplaceService,
    TypeOrmModule,
  ],
})
export class CropListingsModule {}