import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import {
  TypeOrmModule,
} from '@nestjs/typeorm';

import {
  createObserveModule,
} from '@nestjs/observe';

// Main Application
import {
  AppController,
} from './app.controller.js';

import {
  AppService,
} from './app.service.js';

// Database Configuration
import {
  databaseConfig,
} from './config/database.config.js';

// User Management Module
import {
  UsersModule,
} from './users/users.module.js';

// Authentication Module
import {
  AuthModule,
} from './auth/auth.module.js';

// Audit Logs Module
import {
  AuditModule,
} from './audit-logs/audit.module.js';

// Crop Categories Module
import {
  CropCategoriesModule,
} from './crop-categories/crop-categories.module.js';

// Crop Listings and Marketplace Module
import {
  CropListingsModule,
} from './crop-listings/crop-listings.module.js';

// Orders Module
import {
  OrdersModule,
} from './orders/orders.module.js';

// Transportation Module
import {
  TransportModule,
} from './transport/transport.module.js';

// Delivery Module
import {
  DeliveryModule,
} from './delivery/delivery.module.js';

// Payments Module
import {
  PaymentsModule,
} from './payments/payments.module.js';

// Dispute Management Module
import {
  DisputesModule,
} from './disputes/disputes.module.js';

// Reports and Analytics Module
import {
  ReportsModule,
} from './reports/reports.module.js';

import { MarketPricesModule } from './market-prices/market-prices.module.js';
import { SmartMatchingModule } from './smart-matching/smart-matching.module.js';
import { NotificationsController } from './notifications/notifications.controller.js';
import { NotificationsService } from './notifications/notifications.service.js';
import { RolesGuard } from './common/guards/roles.guard.js';

// NestJS Observe Configuration
export const {
  ObserveModule,
  ObserveInstrument,
} = createObserveModule();

@Module({
  imports: [

    // Environment Variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // PostgreSQL Database Connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: databaseConfig,
    }),

    // Application Monitoring
    ObserveModule.forRoot({
      appKey:
        process.env.OBSERVE_APP_KEY ??
        'YOUR_APP_KEY',

      appSecret:
        process.env.OBSERVE_APP_SECRET ??
        'YOUR_APP_SECRET',

      serviceId: 'backend',
    }),

    // User Management
    UsersModule,

    // Authentication
    AuthModule,

    // Audit Logging
    AuditModule,

    // Crop Categories
    CropCategoriesModule,

    // Crop Listings and Marketplace
    CropListingsModule,

    // Buyer Profiles and Orders
    OrdersModule,

    // Transportation Management
    TransportModule,

    // Delivery Management
    DeliveryModule,

    // Payment Management
    PaymentsModule,

    // Dispute Management
    DisputesModule,

    // Reports and Analytics
    ReportsModule,
    MarketPricesModule,
    SmartMatchingModule,
  ],

  controllers: [
    AppController,
    NotificationsController,
  ],

  providers: [
    AppService,
    NotificationsService,
    RolesGuard,
  ],
})
export class AppModule {}