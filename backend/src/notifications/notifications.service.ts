import {
  Injectable,
  ForbiddenException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

import {
  CropListing,
  ListingStatus,
} from '../crop-listings/entities/crop-listing.entity.js';

import {
  FarmerProfile,
} from '../crop-listings/entities/farmer-profile.entity.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly db: DataSource,
  ) {}

  // 1. Retrieve notifications according to user role
  async getNotifications(
    uid: string,
    role: UserRole,
  ) {
    switch (role) {
      case UserRole.FARMER:
        return this.farmerNotifications(uid);

      case UserRole.BUYER:
        return this.buyerNotifications(uid);

      case UserRole.TRANSPORTER:
        return this.transporterNotifications(uid);

      case UserRole.ADMIN:
        return this.adminNotifications();

      default:
        throw new ForbiddenException(
          'Unauthorized user role',
        );
    }
  }

  // 2. Farmer notifications
  private async farmerNotifications(uid: string) {

    // Find listings approaching availability deadline
    const urgentCrops = await this.db
      .getRepository(CropListing)
      .createQueryBuilder('crop')

      .innerJoin(
        FarmerProfile,
        'farmer',
        'farmer.id = crop.farmerId',
      )

      .where(
        'farmer.userId = :uid',
        { uid },
      )

      .andWhere(
        'crop.status = :status',
        {
          status: ListingStatus.ACTIVE,
        },
      )

      .andWhere(
        'crop.quantityAvailable > 0',
      )

      .andWhere(`
        crop.availableUntil BETWEEN
        (CURRENT_TIMESTAMP AT TIME ZONE
        'Asia/Karachi')::date

        AND

        (CURRENT_TIMESTAMP AT TIME ZONE
        'Asia/Karachi')::date + 3
      `)

      .orderBy('crop.availableUntil', 'ASC')
      .take(100)
      .getMany();

    // Find pending buyer requests
    const pendingOrders = await this.db.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.status,
        o.total_amount,
        o.created_at

      FROM public.orders o

      JOIN public.farmer_profiles f
        ON f.id = o.farmer_id

      WHERE f.user_id = $1
        AND o.status = 'REQUESTED'

      ORDER BY o.created_at DESC
      LIMIT 100
      `,
      [uid],
    );

    // Find payments awaiting confirmation
    const pendingPayments = await this.db.query(
      `
      SELECT
        p.id,
        p.order_id,
        p.amount,
        p.status,
        o.order_number

      FROM public.payments p

      JOIN public.orders o
        ON o.id = p.order_id

      JOIN public.farmer_profiles f
        ON f.id = o.farmer_id

      WHERE f.user_id = $1
        AND p.status = 'REPORTED'

      ORDER BY p.created_at DESC
      LIMIT 100
      `,
      [uid],
    );

    return {
      role: 'FARMER',

      totalNotifications:
        urgentCrops.length +
        pendingOrders.length +
        pendingPayments.length,

      urgencyAlerts: urgentCrops.map((crop) => ({
        listingId: crop.id,
        cropName: crop.title,
        availableQuantity: crop.quantityAvailable,
        unit: crop.unit,
        availableUntil: crop.availableUntil,
        priority: 'HIGH',
        message:
          crop.title +
          ' has unsold stock and its availability deadline is within 3 days.',
      })),

      pendingOrders,

      pendingPayments,
    };
  }

  // 3. Buyer notifications
  private async buyerNotifications(uid: string) {

    // Retrieve recent order updates
    const orderUpdates = await this.db.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.status,
        o.total_amount,
        o.updated_at

      FROM public.orders o

      JOIN public.buyer_profiles b
        ON b.id = o.buyer_id

      WHERE b.user_id = $1

      AND o.status IN (
        'ACCEPTED',
        'REJECTED',
        'PROCESSING',
        'READY_FOR_PICKUP',
        'IN_TRANSIT',
        'DELIVERED',
        'COMPLETED'
      )

      AND o.updated_at >=
        CURRENT_TIMESTAMP - INTERVAL '7 days'

      ORDER BY o.updated_at DESC
      LIMIT 100
      `,
      [uid],
    );

    // Find deliveries awaiting buyer confirmation
    const pendingDeliveries = await this.db.query(
      `
      SELECT
        d.id,
        d.order_id,
        o.order_number,
        d.created_at

      FROM public.deliveries d

      JOIN public.orders o
        ON o.id = d.order_id

      JOIN public.buyer_profiles b
        ON b.id = o.buyer_id

      WHERE b.user_id = $1
        AND d.confirmed_at IS NULL

        AND NOT EXISTS (
          SELECT 1
          FROM public.disputes ds
          WHERE ds.order_id = o.id
            AND ds.status = 'OPEN'
        )

      ORDER BY d.created_at DESC
      LIMIT 100
      `,
      [uid],
    );

    return {
      role: 'BUYER',

      totalNotifications:
        orderUpdates.length +
        pendingDeliveries.length,

      orderUpdates,

      pendingDeliveries,
    };
  }

  // 4. Transporter notifications
  private async transporterNotifications(
    uid: string,
  ) {

    // Find eligible transportation requests
    const availableJobs = await this.db.query(
      `
      SELECT
        b.id,
        b.region,
        b.weight_kg,
        b.status,
        b.created_at

      FROM public.transport_bookings b

      JOIN public.driver_profiles d
        ON d.user_id = $1

      WHERE b.status = 'OPEN'
        AND b.weight_kg <= d.capacity_kg

      ORDER BY b.created_at DESC
      LIMIT 100
      `,
      [uid],
    );

    // Retrieve active assigned jobs
    const assignedJobs = await this.db.query(
      `
      SELECT
        b.id,
        b.order_id,
        b.pickup,
        b.region,
        b.status,
        b.weight_kg

      FROM public.transport_bookings b

      JOIN public.driver_profiles d
        ON d.id = b.driver_id

      WHERE d.user_id = $1

      AND b.status IN (
        'ASSIGNED',
        'IN_TRANSIT'
      )

      ORDER BY b.created_at DESC
      LIMIT 100
      `,
      [uid],
    );

    return {
      role: 'TRANSPORTER',

      totalNotifications:
        availableJobs.length +
        assignedJobs.length,

      availableJobs,

      assignedJobs,
    };
  }

  // 5. Administrator notifications
  private async adminNotifications() {

    // Retrieve unresolved complaints
    const openDisputes = await this.db.query(`
      SELECT
        id,
        order_id,
        reason,
        status,
        created_at

      FROM public.disputes

      WHERE status = 'OPEN'

      ORDER BY created_at ASC
      LIMIT 100
    `);

    // Retrieve pending farmer verifications
    const pendingFarmers = await this.db
      .getRepository(FarmerProfile)
      .createQueryBuilder('farmer')

      .select([
        'farmer.id',
        'farmer.userId',
        'farmer.verificationStatus',
      ])

      .where(
        'farmer.verificationStatus = :status',
        {
          status: 'PENDING',
        },
      )

      .take(100)
      .getMany();

    return {
      role: 'ADMIN',

      totalNotifications:
        openDisputes.length +
        pendingFarmers.length,

      openDisputes,

      pendingFarmers,
    };
  }
}