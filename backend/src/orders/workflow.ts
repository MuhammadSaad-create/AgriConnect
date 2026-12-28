import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import type { EntityManager } from 'typeorm';

import type {
  AuditService,
} from '../audit-logs/audit.service.js';

import {
  BuyerProfile,
} from './entities/buyer-profile.entity.js';

import {
  FarmerProfile,
} from '../crop-listings/entities/farmer-profile.entity.js';

import {
  Order,
  OrderStatus,
} from './entities/order.entity.js';
import { build } from 'vite';

export async function locked(
  m: EntityManager,
  id: string,
  status?: OrderStatus,
) {
  const order = await m.findOne(Order, {
    where: { id },
    lock: { mode: 'pessimistic_write' },
  });

  if (!order) {
    throw new NotFoundException('Order not found');
  }

  if (status && order.status !== status) {
    throw new ConflictException(
      'Expected ' + status,
    );
  }

  return order;
}

export async function owner(
  m: EntityManager,
  order: Order,
  userId: string,
  side: 'buyer' | 'farmer',
) {
  const profile = side === 'buyer'
    ? await m.findOneBy(BuyerProfile, {
        id: order.buyerId,
        userId,
      })
    : await m.findOneBy(FarmerProfile, {
        id: order.farmerId,
        userId,
      });

  if (!profile) {
    throw new NotFoundException('Order not found');
  }
}

export async function advance(
  m: EntityManager,
  audit: AuditService,
  uid: string,
  order: Order,
  status: OrderStatus,
) {
  order.status = status;

  await m.save(order);

  await m.query(
    'INSERT INTO public.order_events (order_id, status) VALUES ($1, $2)',
    [order.id, status],
  );

  await audit.record(
    m,
    uid,
    'UPDATE',
    'orders',
    order.id,
    'Order status ' + status,
  );
}