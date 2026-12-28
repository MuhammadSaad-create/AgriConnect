import { Module } from '@nestjs/common';

import {
  TypeOrmModule,
} from '@nestjs/typeorm';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  CropListing,
} from '../crop-listings/entities/crop-listing.entity.js';

import {
  FarmerProfile,
} from '../crop-listings/entities/farmer-profile.entity.js';

import {
  CropCategory,
} from '../crop-categories/entities/crop-category.entity.js';

import {
  User,
} from '../users/entities/user.entity.js';

import {
  SmartMatchingController,
} from './smart-matching.controller.js';

import {
  SmartMatchingService,
} from './smart-matching.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CropListing,
      FarmerProfile,
      CropCategory,
      User,
    ]),
  ],

  controllers: [
    SmartMatchingController,
  ],

  providers: [
    SmartMatchingService,
    RolesGuard,
  ],

  exports: [
    SmartMatchingService,
  ],
})
export class SmartMatchingModule {}