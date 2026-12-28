import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  AuditService,
} from '../audit-logs/audit.service.js';

import {
  Order,
  OrderStatus,
} from '../orders/entities/order.entity.js';

import {
  locked,
  owner,
} from '../orders/workflow.js';

import type {
  OpenDisputeDto,
  ResolveDisputeDto,
} from './dto/disputes.dto.js';

import {
  Delivery,
} from '../delivery/entities/deliveries.entity.js';

import {
  Dispute,
} from './entities/disputes.entity.js';

@Injectable()
export class DisputesService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  async open(
    uid: string,
    id: string,
    dto: OpenDisputeDto,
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
        !delivery ||
        delivery.confirmedAt
      ) {
        throw new ConflictException(
          'Report issues before confirming receipt',
        );
      }

      if (
        await m.findOneBy(Dispute, {
          orderId: id,
        })
      ) {
        throw new ConflictException(
          'Already reported',
        );
      }

      const row = await m.save(Dispute, {
        orderId: id,
        reason: dto.reason,
        status: 'OPEN',
      });

      await this.audit.record(
        m,
        uid,
        'CREATE',
        'disputes',
        row.id,
        'Buyer reported discrepancy',
      );

      return row;
    });
  }

  async queue(_uid: string) {
    return this.db.query(`
      SELECT d.*, e.evidence
      FROM public.disputes d

      JOIN public.deliveries e
        ON e.order_id = d.order_id

      WHERE d.status = 'OPEN'

      ORDER BY d.created_at
      LIMIT 100
    `);
  }

  async resolve(
    uid: string,
    id: string,
    dto: ResolveDisputeDto,
  ) {
    return this.db.transaction(async (m) => {
      await locked(
        m,
        id,
        OrderStatus.DELIVERED,
      );

      const row = await m.findOneBy(
        Dispute,
        { orderId: id },
      );

      if (!row || row.status !== 'OPEN') {
        throw new ConflictException(
          'No open dispute',
        );
      }

      row.status = 'RESOLVED';
      row.resolution = dto.resolution;
      row.resolvedBy = uid;

      await m.save(row);

      await this.audit.record(
        m,
        uid,
        'UPDATE',
        'disputes',
        row.id,
        'Admin resolved dispute',
      );

      return row;
    });
  }

  async detail(uid: string, id: string) {
    const order = await this.db.manager.findOneBy(
      Order,
      { id },
    );

    if (!order) {
      throw new NotFoundException();
    }

    await owner(
      this.db.manager,
      order,
      uid,
      'buyer',
    );

    const row = await this.db.manager.findOneBy(
      Dispute,
      { orderId: id },
    );

    if (!row) {
      throw new NotFoundException();
    }

    return row;
  }
}