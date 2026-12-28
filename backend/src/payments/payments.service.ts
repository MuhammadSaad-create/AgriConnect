import {
  Injectable,
  ConflictException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  AuditService,
} from '../audit-logs/audit.service.js';

import {
  OrderStatus,
} from '../orders/entities/order.entity.js';

import {
  locked,
  owner,
  advance,
} from '../orders/workflow.js';

import type {
  RecordPaymentDto,
} from './dto/payments.dto.js';

import {
  Delivery,
} from '../delivery/entities/deliveries.entity.js';

import {
  Payment,
} from './entities/payments.entity.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  async report(
    uid: string,
    id: string,
    dto: RecordPaymentDto,
  ) {
    return this.db.transaction(async (m) => {
      const order = await locked(m, id);

      await owner(m, order, uid, 'buyer');

      const delivery = await m.findOneBy(
        Delivery,
        { orderId: id },
      );

      if (
        order.status !== OrderStatus.DELIVERED ||
        !delivery?.confirmedAt
      ) {
        throw new ConflictException(
          'Confirm delivery first',
        );
      }

      const result = await m
        .createQueryBuilder()
        .insert()
        .into(Payment)
        .values({
          orderId: id,
          amount: order.totalAmount,
          method: dto.method,
          reference: dto.reference,
          status: 'REPORTED',
        })
        .orIgnore()
        .returning('*')
        .execute();

      if (!result.raw.length) {
        throw new ConflictException(
          'Duplicate order or reference',
        );
      }

      const row = await m.findOneByOrFail(
        Payment,
        { orderId: id },
      );

      await this.audit.record(
        m,
        uid,
        'CREATE',
        'payments',
        row.id,
        'Buyer reported payment',
      );

      return row;
    });
  }

  async confirm(uid: string, id: string) {
    return this.db.transaction(async (m) => {
      const order = await locked(m, id);

      await owner(m, order, uid, 'farmer');

      const row = await m.findOneBy(
        Payment,
        { orderId: id },
      );

      if (
        order.status !== OrderStatus.DELIVERED ||
        row?.status !== 'REPORTED'
      ) {
        throw new ConflictException(
          'No pending record',
        );
      }

      row.status = 'CONFIRMED';

      await m.save(row);

      await this.audit.record(
        m,
        uid,
        'UPDATE',
        'payments',
        row.id,
        'Farmer acknowledged payment',
      );

      await advance(
        m,
        this.audit,
        uid,
        order,
        OrderStatus.COMPLETED,
      );

      return row;
    });
  }

  async history(uid: string) {
    return this.db.query(
      `
      SELECT p.*, o.order_number
      FROM public.payments p

      JOIN public.orders o
        ON p.order_id = o.id

      JOIN public.buyer_profiles b
        ON b.id = o.buyer_id

      JOIN public.farmer_profiles f
        ON f.id = o.farmer_id

      WHERE b.user_id = $1
         OR f.user_id = $1

      ORDER BY p.created_at DESC
      LIMIT 100
      `,
      [uid],
    );
  }
}