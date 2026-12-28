import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { DataSource, QueryFailedError } from 'typeorm';

import { AuditService } from
  '../audit-logs/audit.service.js';

import { CropCategory } from
  '../crop-categories/entities/crop-category.entity.js';

import {
  FarmerProfile,
  VerificationStatus,
} from './entities/farmer-profile.entity.js';

import {
  CropListing,
  ListingStatus,
} from './entities/crop-listing.entity.js';

import {
  CreateFarmerProfileDto,
  CreateCropListingDto,
  VerifyFarmerDto,
} from './dto/create-listing.dto.js';

@Injectable()
export class CropListingsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async createFarmerProfile(
    userId: string,
    dto: CreateFarmerProfileDto,
  ) {
    try {
      return await this.dataSource.transaction(
        async (manager) => {
          const repository =
            manager.getRepository(FarmerProfile);

          const existing = await repository.findOneBy({
            userId,
          });

          if (existing) {
            throw new ConflictException(
              'Farmer profile already exists',
            );
          }

          const profile = repository.create({
            userId,
            farmName: dto.farmName.trim(),
            location: dto.location.trim(),
            contact: dto.contact,
            verificationStatus:
              VerificationStatus.PENDING,
          });

          const saved = await repository.save(profile);

          await this.auditService.record(
            manager,
            userId,
            'CREATE',
            'farmer_profiles',
            saved.id,
            'Farmer profile created',
          );

          return saved;
        },
      );
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const databaseError = error.driverError as {
          code?: string;
        };

        if (databaseError.code === '23505') {
          throw new ConflictException(
            'Farmer profile already exists',
          );
        }
      }

      throw error;
    }
  }

  async getMyFarmerProfile(userId: string) {
    const profile = await this.dataSource
      .getRepository(FarmerProfile)
      .findOneBy({ userId });

    if (!profile) {
      throw new NotFoundException(
        'Farmer profile not found',
      );
    }

    return profile;
  }

  async getFarmerProfiles() {
    return this.dataSource
      .getRepository(FarmerProfile)
      .find({
        order: { createdAt: 'DESC' },
      });
  }

  async verifyFarmer(
    profileId: string,
    dto: VerifyFarmerDto,
    adminId: string,
  ) {
    return this.dataSource.transaction(
      async (manager) => {
        const repository =
          manager.getRepository(FarmerProfile);

        const profile = await repository.findOne({
          where: { id: profileId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!profile) {
          throw new NotFoundException(
            'Farmer profile not found',
          );
        }

        if (
          profile.verificationStatus ===
          dto.verificationStatus
        ) {
          throw new BadRequestException(
            'Farmer already has this verification status',
          );
        }

        profile.verificationStatus =
          dto.verificationStatus;

        const saved = await repository.save(profile);

        await this.auditService.record(
          manager,
          adminId,
          'UPDATE',
          'farmer_profiles',
          saved.id,
          `Farmer verification changed to ${saved.verificationStatus}`,
        );

        return saved;
      },
    );
  }

  async createListing(
    userId: string,
    dto: CreateCropListingDto,
  ) {
    return this.dataSource.transaction(
      async (manager) => {
        const farmer = await manager
          .getRepository(FarmerProfile)
          .findOne({
            where: { userId },
            lock: { mode: 'pessimistic_read' },
          });

        if (!farmer) {
          throw new BadRequestException(
            'Create your farmer profile first',
          );
        }

        if (
          farmer.verificationStatus !==
          VerificationStatus.APPROVED
        ) {
          throw new ForbiddenException(
            'Admin verification is required',
          );
        }

        const category = await manager
          .getRepository(CropCategory)
          .findOne({
            where: {
              id: dto.categoryId,
              active: true,
            },
            lock: { mode: 'pessimistic_read' },
          });

        if (!category) {
          throw new NotFoundException(
            'Active crop category not found',
          );
        }

        if (dto.availableUntil < dto.availableFrom) {
          throw new BadRequestException(
            'Invalid availability date range',
          );
        }

        if (
          dto.harvestDate &&
          dto.harvestDate > dto.availableFrom
        ) {
          throw new BadRequestException(
            'Harvest date cannot be after availability date',
          );
        }

        const today = new Intl.DateTimeFormat(
          'en-CA',
          {
            timeZone: 'Asia/Karachi',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          },
        ).format(new Date());

        if (dto.availableUntil < today) {
          throw new BadRequestException(
            'Cannot create an expired listing',
          );
        }

        const repository =
          manager.getRepository(CropListing);

        const listing = repository.create({
          farmerId: farmer.id,
          categoryId: category.id,

          title: dto.title.trim(),
          description: dto.description.trim(),

          quantityListed: dto.quantityListed,
          quantityAvailable: dto.quantityListed,

          unit: dto.unit,

          pricePerUnit: dto.pricePerUnit.toFixed(2),

          qualityGrade: dto.qualityGrade,
          location: dto.location.trim(),

          harvestDate: dto.harvestDate ?? null,

          availableFrom: dto.availableFrom,
          availableUntil: dto.availableUntil,

          status: ListingStatus.ACTIVE,
        });

        const saved = await repository.save(listing);

        await this.auditService.record(
          manager,
          userId,
          'CREATE',
          'crop_listings',
          saved.id,
          'Crop listing created',
        );

        return saved;
      },
    );
  }
}