import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import { AuditService } from '../audit-logs/audit.service.js';
import { BuyerProfile } from './entities/buyer-profile.entity.js';
import type { CreateBuyerProfileDto } from './dto/create-buyer-profile.dto.js';

@Injectable()
export class BuyersService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  async create(userId: string, dto: CreateBuyerProfileDto) {
    try {
      return await this.db.transaction(async (manager) => {
        const repo = manager.getRepository(BuyerProfile);
        const profile = await repo.save(repo.create({
          userId,
          organizationName: dto.organizationName,
          buyerType: dto.buyerType,
          location: dto.location,
          contact: dto.contact,
        }));

        await this.audit.record(
          manager, userId, 'CREATE', 'buyer_profiles', profile.id, 'Buyer profile created',
        );
        return profile;
      });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const cause = error.driverError as { code?: string; table?: string };
        if (cause.code === '23505' && cause.table === 'buyer_profiles') {
          throw new ConflictException('Buyer profile already exists');
        }
      }
      throw error;
    }
  }

  async mine(userId: string) {
    const profile = await this.db.getRepository(BuyerProfile).findOneBy({ userId });
    if (!profile) throw new NotFoundException('Create your buyer profile first');
    return profile;
  }
}
