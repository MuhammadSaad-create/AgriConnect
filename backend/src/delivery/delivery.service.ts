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
  OrderStatus,
} from '../orders/entities/order.entity.js';

import {
  locked,
  owner,
  advance,
} from '../orders/workflow.js';

import type {
  EvidenceDto,
} from './dto/delivery.dto.js';

import {
  DriverProfile,
} from '../transport/entities/driver-profiles.entity.js';

import {
  Booking,
} from '../transport/entities/transport-bookings.entity.js';

import {
  Delivery,
} from './entities/deliveries.entity.js';

@Injectable()
export class DeliveryService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  // Manage pickup and delivery operations
  private async move(
    uid: string,
    id: string,
    dto?: EvidenceDto,
  ) {
    return this.db.transaction(async (m) => {

      // Find registered driver
      const driver = await m.findOneBy(
        DriverProfile,
        { userId: uid },
      );

      if (!driver) {
        throw new NotFoundException();
      }

      // Verify assigned transportation booking
      const job = await m.findOneBy(Booking, {
        orderId: id,
        driverId: driver.id,
      });

      if (!job) {
        throw new NotFoundException();
      }

      // Lock and verify current order status
      const order = await locked(
        m,
        id,
        dto
          ? OrderStatus.IN_TRANSIT
          : OrderStatus.READY_FOR_PICKUP,
      );

      // Validate booking status
      if (
        job.status !==
        (dto ? 'IN_TRANSIT' : 'ASSIGNED')
      ) {
        throw new ConflictException();
      }

      // Determine next order status
      const next = dto
        ? OrderStatus.DELIVERED
        : OrderStatus.IN_TRANSIT;

      // Save delivery evidence
      if (dto) {
        const row = await m.save(Delivery, {
          orderId: id,
          bookingId: job.id,
          evidence: dto.evidence,
        });

        await this.audit.record(
          m,
          uid,
          'CREATE',
          'deliveries',
          row.id,
          'Delivery recorded',
        );
      }

      // Update transportation booking
      job.status = next;

      await m.save(job);

      await this.audit.record(
        m,
        uid,
        'UPDATE',
        'transport_bookings',
        job.id,
        'Booking ' + next,
      );

      // Update order status and history
      await advance(
        m,
        this.audit,
        uid,
        order,
        next,
      );

      return job;
    });
  }

  // Transporter picks up crops
  pickup(uid: string, id: string) {
    return this.move(uid, id);
  }

  // Transporter delivers crops
  deliver(
    uid: string,
    id: string,
    dto: EvidenceDto,
  ) {
    return this.move(uid, id, dto);
  }

  // Buyer confirms delivery
  async confirm(uid: string, id: string) {
    return this.db.transaction(async (m) => {

      const order = await locked(m, id);

      // Verify buyer ownership
      await owner(m, order, uid, 'buyer');

      // Check delivery status
      if (order.status !== OrderStatus.DELIVERED) {
        throw new ConflictException();
      }

      // Find delivery record
      const row = await m.findOneBy(
        Delivery,
        { orderId: id },
      );

      if (!row || row.confirmedAt) {
        throw new ConflictException(
          'Check delivery status',
        );
      }

      // Check unresolved disputes
      const open = await m.query(
        `
        SELECT id
        FROM public.disputes
        WHERE order_id = $1
        AND status = 'OPEN'
        `,
        [id],
      );

      if (open.length) {
        throw new ConflictException(
          'Resolve dispute first',
        );
      }

      // Record buyer confirmation time
      row.confirmedAt = new Date();

      await m.save(row);

      // Maintain audit log
      await this.audit.record(
        m,
        uid,
        'UPDATE',
        'deliveries',
        row.id,
        'Buyer confirmed receipt',
      );

      return row;
    });
  }
}