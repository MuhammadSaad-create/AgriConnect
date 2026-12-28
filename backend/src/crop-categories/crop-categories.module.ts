import { Module } from '@nestjs/common';

import { TypeOrmModule } from '@nestjs/typeorm';

import {
  CropCategory,
} from './entities/crop-category.entity.js';

import {
  CropCategoriesController,
} from './crop-categories.controller.js';

import {
  CropCategoriesService,
} from './crop-categories.service.js';

import {
  AuditModule,
} from '../audit-logs/audit.module.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([CropCategory]),
    AuditModule,
  ],

  controllers: [
    CropCategoriesController,
  ],

  providers: [
    CropCategoriesService,
    RolesGuard,
  ],

  exports: [
    CropCategoriesService,
    TypeOrmModule,
  ],
})
export class CropCategoriesModule {}