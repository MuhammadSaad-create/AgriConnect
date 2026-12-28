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
} from '../orders/workflow.js';

import type {
  DriverDto,
  BookingDto,
} from './dto/transport.dto.js';

import {
  DriverProfile,
} from './entities/driver-profiles.entity.js';

import {
  Booking,
} from './entities/transport-bookings.entity.js';

@Injectable()
export class TransportService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  // 1. Register transporter vehicle
  async register(uid: string, dto: DriverDto) {
    return this.db.transaction(async (m) => {
      const result = await m
        .createQueryBuilder()
        .insert()
        .into(DriverProfile)
        .values({
          userId: uid,
          vehicle: dto.vehicle,
          registration: dto.registration,
          capacityKg: dto.capacityKg,
        })
        .orIgnore()
        .returning('*')
        .execute();

      if (!result.raw.length) {
        throw new ConflictException(
          'Profile or vehicle already registered',
        );
      }

      const row = await m.findOneByOrFail(
        DriverProfile,
        { userId: uid },
      );

      await this.audit.record(
        m,
        uid,
        'CREATE',
        'driver_profiles',
        row.id,
        'Registered vehicle',
      );

      return row;
    });
  }

  // 2. Farmer requests transportation
  async request(
    uid: string,
    id: string,
    dto: BookingDto,
  ) {
    return this.db.transaction(async (m) => {
      const order = await locked(m, id);

      await owner(m, order, uid, 'farmer');

      if (
        order.status !== OrderStatus.READY_FOR_PICKUP
      ) {
        throw new ConflictException(
          'Prepare order first',
        );
      }

      if (
        await m.findOneBy(Booking, { orderId: id })
      ) {
        throw new ConflictException(
          'Already booked',
        );
      }

      const row = await m.save(Booking, {
        orderId: id,
        pickup: dto.pickup,
        region: dto.region,
        weightKg: dto.weightKg,
        status: 'OPEN',
      });

      await this.audit.record(
        m,
        uid,
        'CREATE',
        'transport_bookings',
        row.id,
        'Requested transport',
      );

      return row;
    });
  }

  // 3. Display eligible transportation jobs
  async jobs(uid: string) {
    const driver = await this.db.manager.findOneBy(
      DriverProfile,
      { userId: uid },
    );

    if (!driver) {
      throw new NotFoundException(
        'Register a vehicle first',
      );
    }

    return this.db
      .getRepository(Booking)
      .createQueryBuilder('b')
      .select([
        'b.id',
        'b.region',
        'b.weightKg',
        'b.createdAt',
      ])
      .where(
        'b.status = :status AND b.weightKg <= :kg',
        {
          status: 'OPEN',
          kg: driver.capacityKg,
        },
      )
      .orderBy('b.createdAt', 'ASC')
      .take(100)
      .getMany();
  }

  // 4. Transporter accepts a transportation job
  async claim(uid: string, id: string) {
    return this.db.transaction(async (m) => {
      const driver = await m.findOneBy(
        DriverProfile,
        { userId: uid },
      );

      if (!driver) {
        throw new NotFoundException();
      }

      const row = await m.findOne(Booking, {
        where: { id },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!row) {
        throw new NotFoundException();
      }

      if (
        row.status !== 'OPEN' ||
        driver.capacityKg < row.weightKg
      ) {
        throw new ConflictException(
          'Unavailable or overweight',
        );
      }

      row.driverId = driver.id;
      row.status = 'ASSIGNED';

      await m.save(row);

      await this.audit.record(
        m,
        uid,
        'UPDATE',
        'transport_bookings',
        row.id,
        'Assigned transport',
      );

      return row;
    });
  }

  // 5. View assigned transportation jobs
  async mine(uid: string) {
    const driver = await this.db.manager.findOneBy(
      DriverProfile,
      { userId: uid },
    );

    if (!driver) {
      throw new NotFoundException();
    }

    return this.db.query(
      `
      SELECT
        b.id,
        b.order_id,
        b.pickup,
        b.status,
        b.weight_kg,
        o.delivery_address,
        o.requested_delivery_date

      FROM public.transport_bookings b

      JOIN public.orders o
        ON o.id = b.order_id

      WHERE b.driver_id = $1
        AND b.status IN ('ASSIGNED', 'IN_TRANSIT')

      ORDER BY b.created_at
      `,
      [driver.id],
    );
  }
}