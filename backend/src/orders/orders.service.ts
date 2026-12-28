import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DataSource, type EntityManager } from 'typeorm';
import { AuditService } from '../audit-logs/audit.service.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { UserStatus } from '../common/enums/user-status.enum.js';
import { CropCategory } from '../crop-categories/entities/crop-category.entity.js';
import { CropListing, ListingStatus } from '../crop-listings/entities/crop-listing.entity.js';
import { FarmerProfile, VerificationStatus } from '../crop-listings/entities/farmer-profile.entity.js';
import { User } from '../users/entities/user.entity.js';
import { BuyerProfile } from './entities/buyer-profile.entity.js';
import { Order, OrderStatus as S } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';
import type { CreateOrderDto, OrderPageDto } from './dto/order.dto.js';

export interface Actor {
  id: string;
  role: UserRole;
}

// Multiply whole units by the price in paisa, without rounding through a float.
function totalFor(price: string, quantity: number): string {
  const [rupees, fraction = ''] = price.split('.');
  const paisa = BigInt(rupees + fraction.padEnd(2, '0')) * BigInt(quantity);
  return (paisa / 100n).toString() + '.' + (paisa % 100n).toString().padStart(2, '0');
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  // Keep the buyer-facing history and the admin audit log in the same transaction.
  private async record(m: EntityManager, actor: Actor, order: Order) {
    await m.query(
      'INSERT INTO public.order_events (order_id, status) VALUES ($1, $2)',
      [order.id, order.status],
    );
    await this.audit.record(
      m, actor.id, order.status === S.REQUESTED ? 'CREATE' : 'UPDATE',
      'orders', order.id, 'Order status ' + order.status,
    );
  }

  async place(actor: Actor, dto: CreateOrderDto) {
    if (actor.role !== UserRole.BUYER) throw new ForbiddenException();
    return this.db.transaction(async (m) => {
      const buyer = await m.getRepository(BuyerProfile).findOneBy({ userId: actor.id });
      if (!buyer) throw new BadRequestException('Create your buyer profile first');

      // The second buyer waits here, then sees the first buyer's committed stock.
      const listings = m.getRepository(CropListing);
      const crop = await listings.findOne({
        where: { id: dto.cropListingId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!crop) throw new NotFoundException('Listing not found');

      const farmer = await m.getRepository(FarmerProfile).findOne({
        where: { id: crop.farmerId, verificationStatus: VerificationStatus.APPROVED },
        lock: { mode: 'pessimistic_read' },
      });
      if (!farmer || farmer.userId === actor.id) {
        throw new ConflictException('Farmer is not eligible for this order');
      }
      const seller = await m.getRepository(User).findOne({
        where: { id: farmer.userId, role: UserRole.FARMER, status: UserStatus.ACTIVE },
        lock: { mode: 'pessimistic_read' },
      });
      const category = await m.getRepository(CropCategory).findOne({
        where: { id: crop.categoryId, active: true },
        lock: { mode: 'pessimistic_read' },
      });

      const [clock] = await m.query(
        "SELECT to_char(clock_timestamp() AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD') AS today",
      ) as { today: string }[];
      const today = clock!.today;

      if (!seller || !category || crop.status !== ListingStatus.ACTIVE ||
          today < crop.availableFrom || today > crop.availableUntil) {
        throw new ConflictException('Listing is unavailable');
      }
      if (dto.requestedDeliveryDate < today || dto.requestedDeliveryDate > crop.availableUntil) {
        throw new BadRequestException('Choose a delivery date from today through availableUntil');
      }
      if (dto.quantity > crop.quantityAvailable) {
        throw new ConflictException('Insufficient available stock');
      }

      crop.quantityAvailable -= dto.quantity;
      if (crop.quantityAvailable === 0) crop.status = ListingStatus.SOLD_OUT;
      await listings.save(crop);

      const amount = totalFor(crop.pricePerUnit, dto.quantity);
      const orders = m.getRepository(Order);
      const order = await orders.save(orders.create({
        orderNumber: 'AC-' + randomUUID(),
        buyerId: buyer.id,
        farmerId: farmer.id,
        requestedDeliveryDate: dto.requestedDeliveryDate,
        deliveryAddress: dto.deliveryAddress,
        totalAmount: amount,
        status: S.REQUESTED,
      }));

      const items = m.getRepository(OrderItem);
      const item = await items.save(items.create({
        orderId: order.id,
        cropListingId: crop.id,
        title: crop.title,
        unit: crop.unit,
        qualityGrade: crop.qualityGrade,
        quantity: dto.quantity,
        agreedUnitPrice: crop.pricePerUnit,
        lineTotal: amount,
      }));
      await this.record(m, actor, order);
      await this.audit.record(
        m, actor.id, 'UPDATE', 'crop_listings', crop.id, 'Reserved stock for ' + order.orderNumber,
      );
      return { ...order, items: [item] };
    });
  }

  // Apply the same ownership rule to both the order list and individual details.
  private visible(actor: Actor) {
    const q = this.db.getRepository(Order).createQueryBuilder('o');
    if (actor.role === UserRole.ADMIN) return q;
    if (actor.role === UserRole.BUYER) {
      return q.innerJoin(BuyerProfile, 'buyer', 'buyer.id = o.buyerId')
        .where('buyer.userId = :uid', { uid: actor.id });
    }
    if (actor.role === UserRole.FARMER) {
      return q.innerJoin(FarmerProfile, 'farm', 'farm.id = o.farmerId')
        .where('farm.userId = :uid', { uid: actor.id });
    }
    throw new ForbiddenException();
  }

  async list(actor: Actor, { page, limit }: OrderPageDto) {
    const [data, total] = await this.visible(actor)
      .orderBy('o.createdAt', 'DESC').addOrderBy('o.id', 'DESC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return { page, limit, total, totalPages: Math.ceil(total / limit), data };
  }

  async detail(actor: Actor, id: string) {
    const order = await this.visible(actor).andWhere('o.id = :id', { id }).getOne();
    if (!order) throw new NotFoundException('Order not found');
    const items = await this.db.getRepository(OrderItem).findBy({ orderId: id });
    const history = await this.db.query(
      'SELECT status, created_at AS "createdAt" FROM public.order_events WHERE order_id = $1 ORDER BY id',
      [id],
    ) as { status: string; createdAt: Date }[];
    return { ...order, items, history };
  }

  private async release(m: EntityManager, actor: Actor, order: Order) {
    const items = await m.getRepository(OrderItem).find({
      where: { orderId: order.id }, order: { cropListingId: 'ASC' },
    });
    if (!items.length) throw new ConflictException('Order items missing');
    const listings = m.getRepository(CropListing);
    for (const item of items) {
      const crop = await listings.findOne({
        where: { id: item.cropListingId, farmerId: order.farmerId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!crop || crop.quantityAvailable + item.quantity > crop.quantityListed) {
        throw new ConflictException('Stock mismatch. No changes saved');
      }
      crop.quantityAvailable += item.quantity;
      // Preserve a deliberate deactivation by the owner or admin.
      if (crop.status === ListingStatus.SOLD_OUT) crop.status = ListingStatus.ACTIVE;
      await listings.save(crop);
      await this.audit.record(
        m, actor.id, 'UPDATE', 'crop_listings', crop.id, 'Released stock for ' + order.orderNumber,
      );
    }
  }

  async change(actor: Actor, id: string, next: S) {
    return this.db.transaction(async (m) => {
      // Lock the order before checking its state to prevent a double release.
      const orders = m.getRepository(Order);
      const order = await orders.findOne({
        where: { id }, lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Order not found');

      if (next === S.CANCELLED) {
        const buyer = await m.getRepository(BuyerProfile)
          .findOneBy({ id: order.buyerId, userId: actor.id });
        if (actor.role !== UserRole.BUYER || !buyer) throw new ForbiddenException();
      } else {
        const farm = await m.getRepository(FarmerProfile)
          .findOneBy({ id: order.farmerId, userId: actor.id });
        if (actor.role !== UserRole.FARMER || !farm) throw new ForbiddenException();
        if (next !== S.REJECTED && farm.verificationStatus !== VerificationStatus.APPROVED) {
          throw new ForbiddenException('Farmer approval required');
        }
      }

      const allowed =
        (order.status === S.REQUESTED &&
          (next === S.ACCEPTED || next === S.REJECTED || next === S.CANCELLED)) ||
        (order.status === S.ACCEPTED && next === S.PROCESSING) ||
        (order.status === S.PROCESSING && next === S.READY_FOR_PICKUP);
      if (!allowed) throw new ConflictException('Invalid transition from ' + order.status);

      if (next === S.REJECTED || next === S.CANCELLED) {
        await this.release(m, actor, order);
      }
      order.status = next;
      const saved = await orders.save(order);
      await this.record(m, actor, saved);
      return saved;
    });
  }
}
