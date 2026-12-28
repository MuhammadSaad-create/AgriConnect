import 'reflect-metadata';
import { MarketPrice } from '../market-prices/entities/market-price.entity.js';
import { CreateMarketPrices1799000000000 } from './migrations/1799000000000-CreateMarketPrices.js';

import { loadEnvFile } from 'node:process';

import { DataSource } from 'typeorm';

// ==========================================
// USER ENTITY
// ==========================================

import {
  User,
} from '../users/entities/user.entity.js';

// ==========================================
// CROP CATEGORY ENTITY
// ==========================================

import {
  CropCategory,
} from '../crop-categories/entities/crop-category.entity.js';

// ==========================================
// FARMER AND CROP LISTING ENTITIES
// ==========================================

import {
  FarmerProfile,
} from '../crop-listings/entities/farmer-profile.entity.js';

import {
  CropListing,
} from '../crop-listings/entities/crop-listing.entity.js';

// ==========================================
// BUYER AND ORDER ENTITIES
// ==========================================

import {
  BuyerProfile,
} from '../orders/entities/buyer-profile.entity.js';

import {
  Order,
} from '../orders/entities/order.entity.js';

import {
  OrderItem,
} from '../orders/entities/order-item.entity.js';

// ==========================================
// TRANSPORTATION ENTITIES
// ==========================================

import {
  DriverProfile,
} from '../transport/entities/driver-profiles.entity.js';

import {
  Booking,
} from '../transport/entities/transport-bookings.entity.js';

// ==========================================
// DELIVERY ENTITY
// ==========================================

import {
  Delivery,
} from '../delivery/entities/deliveries.entity.js';

// ==========================================
// PAYMENT ENTITY
// ==========================================

import {
  Payment,
} from '../payments/entities/payments.entity.js';

// ==========================================
// DISPUTE ENTITY
// ==========================================

import {
  Dispute,
} from '../disputes/entities/disputes.entity.js';

// ==========================================
// DATABASE MIGRATIONS
// ==========================================

import {
  CreateUsers1798190000000,
} from './migrations/1798190000000-CreateUsers.js';

import {
  AddSessionsAndAudit1798200000000,
} from './migrations/1798200000000-AddSessionsAndAudit.js';

import {
  CreateCropCategories1798300000000,
} from './migrations/1798300000000-CreateCropCategories.js';

import {
  CreateCropListings1798400000000,
} from './migrations/1798400000000-CreateCropListings.js';

import {
  CreateOrders1798500000000,
} from './migrations/1798500000000-CreateOrders.js';

import {
  CreateTransport1798600000000,
} from './migrations/1798600000000-CreateTransport.js';

import {
  CreateDelivery1798700000000,
} from './migrations/1798700000000-CreateDelivery.js';

import {
  CreatePayments1798800000000,
} from './migrations/1798800000000-CreatePayments.js';

import {
  CreateDisputes1798900000000,
} from './migrations/1798900000000-CreateDisputes.js';

// ==========================================
// LOAD ENVIRONMENT VARIABLES
// ==========================================

loadEnvFile('.env');

// ==========================================
// VALIDATE ENVIRONMENT VARIABLES
// ==========================================

function required(key: string): string {
  const value = process.env[key];

  if (!value?.trim()) {
    throw new Error(
      'Missing environment variable ' + key,
    );
  }

  return value;
}

// ==========================================
// VALIDATE DATABASE PORT
// ==========================================

const port = Number(required('DB_PORT'));

if (
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  throw new Error(
    'DB_PORT must be a valid port number',
  );
}

// ==========================================
// TYPEORM DATABASE CONFIGURATION
// ==========================================

export default new DataSource({

  type: 'postgres',

  host: required('DB_HOST'),

  port,

  username: required('DB_USERNAME'),

  password: required('DB_PASSWORD'),

  database: required('DB_NAME'),

  schema: 'public',

  // ========================================
  // REGISTER DATABASE ENTITIES
  // ========================================

  entities: [
    User,

    CropCategory,

    FarmerProfile,
    CropListing,

    BuyerProfile,
    Order,
    OrderItem,

    DriverProfile,
    Booking,

    Delivery,

    Payment,

    Dispute,
    MarketPrice,
  ],

  // ========================================
  // REGISTER DATABASE MIGRATIONS
  // ========================================

  migrations: [
    CreateUsers1798190000000,

    AddSessionsAndAudit1798200000000,

    CreateCropCategories1798300000000,

    CreateCropListings1798400000000,

    CreateOrders1798500000000,

    CreateTransport1798600000000,

    CreateDelivery1798700000000,

    CreatePayments1798800000000,

    CreateDisputes1798900000000,
    CreateMarketPrices1799000000000,
  ],

  // ========================================
  // MIGRATION SETTINGS
  // ========================================

  migrationsTableName: 'migrations',

  migrationsTransactionMode: 'all',

  synchronize: false,

  installExtensions: false,

  uuidExtension: 'pgcrypto',

});