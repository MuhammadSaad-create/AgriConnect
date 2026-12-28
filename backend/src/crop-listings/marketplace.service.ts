import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
} from 'typeorm';

import { AuditService } from
  '../audit-logs/audit.service.js';

import { UserRole } from
  '../common/enums/user-role.enum.js';

import { UserStatus } from
  '../common/enums/user-status.enum.js';

import {
  CropListing,
  ListingStatus,
} from './entities/crop-listing.entity.js';

import {
  FarmerProfile,
  VerificationStatus,
} from './entities/farmer-profile.entity.js';

import { SearchListingsDto } from
  './dto/search-listings.dto.js';

import { UpdateListingDto } from
  './dto/update-listing.dto.js';

@Injectable()
export class MarketplaceService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  // Build a reusable listing query
  private listingQuery() {
    return this.dataSource
      .getRepository(CropListing)
      .createQueryBuilder('listing')
      .innerJoin('listing.category', 'category')
      .innerJoin('listing.farmer', 'farmer')
      .innerJoin('farmer.user', 'seller')
      .addSelect([
        'category.id',
        'category.name',
        'farmer.id',
        'farmer.farmName',
      ]);
  }

  // Public marketplace visibility rules
  private marketplaceQuery() {
    return this.listingQuery()
      .where('listing.status = :activeStatus', {
        activeStatus: ListingStatus.ACTIVE,
      })
      .andWhere('listing.quantityAvailable > 0')
      .andWhere('category.active = TRUE')
      .andWhere('farmer.verificationStatus = :verified', {
        verified: VerificationStatus.APPROVED,
      })
      .andWhere('seller.status = :sellerStatus', {
        sellerStatus: UserStatus.ACTIVE,
      })
      .andWhere('seller.deletedAt IS NULL')
      .andWhere(`
        listing.availableFrom <=
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::date
      `)
      .andWhere(`
        listing.availableUntil >=
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::date
      `);
  }

  // Marketplace search and pagination
  async searchListings(
    dto: SearchListingsDto,
    userId: string,
    role: UserRole,
    ownOnly = false,
  ) {
    if (
      dto.minPrice !== undefined &&
      dto.maxPrice !== undefined &&
      dto.minPrice > dto.maxPrice
    ) {
      throw new BadRequestException(
        'Minimum price cannot exceed maximum price',
      );
    }

    const managementView =
      ownOnly || role === UserRole.ADMIN;

    const query = managementView
      ? this.listingQuery()
      : this.marketplaceQuery();

    if (ownOnly) {
      query.andWhere('farmer.userId = :userId', {
        userId,
      });
    }

    if (dto.search?.trim()) {
      query.andWhere(
        'listing.title ILIKE :search',
        {
          search: `%${dto.search.trim()}%`,
        },
      );
    }

    if (dto.categoryId) {
      query.andWhere(
        'listing.categoryId = :categoryId',
        {
          categoryId: dto.categoryId,
        },
      );
    }

    if (dto.location?.trim()) {
      query.andWhere(
        'listing.location ILIKE :location',
        {
          location: `%${dto.location.trim()}%`,
        },
      );
    }

    if (dto.qualityGrade) {
      query.andWhere(
        'listing.qualityGrade = :qualityGrade',
        {
          qualityGrade: dto.qualityGrade,
        },
      );
    }

    if (dto.unit) {
      query.andWhere(
        'listing.unit = :unit',
        {
          unit: dto.unit,
        },
      );
    }

    if (dto.minPrice !== undefined) {
      query.andWhere(
        'listing.pricePerUnit >= :minPrice',
        {
          minPrice: dto.minPrice,
        },
      );
    }

    if (dto.maxPrice !== undefined) {
      query.andWhere(
        'listing.pricePerUnit <= :maxPrice',
        {
          maxPrice: dto.maxPrice,
        },
      );
    }

    if (dto.minQuantity !== undefined) {
      query.andWhere(
        'listing.quantityAvailable >= :minQuantity',
        {
          minQuantity: dto.minQuantity,
        },
      );
    }

    if (dto.status) {
      if (
        !managementView &&
        dto.status !== ListingStatus.ACTIVE
      ) {
        throw new BadRequestException(
          'Only active listings are visible in the marketplace',
        );
      }

      query.andWhere(
        'listing.status = :filterStatus',
        {
          filterStatus: dto.status,
        },
      );
    }

    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;

    query
      .orderBy('listing.createdAt', 'DESC')
      .addOrderBy('listing.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [listings, total] =
      await query.getManyAndCount();

    return {
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: listings,
    };
  }

  // Get a single crop listing
  async findOne(
    id: string,
    userId: string,
    role: UserRole,
  ) {
    let query = this.marketplaceQuery();

    if (role === UserRole.ADMIN) {
      query = this.listingQuery();
    }

    if (role === UserRole.FARMER) {
      const ownListing = await this.listingQuery()
        .where('listing.id = :id', { id })
        .andWhere('farmer.userId = :userId', {
          userId,
        })
        .getOne();

      if (ownListing) {
        return ownListing;
      }
    }

    const listing = await query
      .andWhere('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException(
        'Crop listing not found',
      );
    }

    return listing;
  }

  // Check ownership before changing a listing
  private async getEditableListing(
    manager: EntityManager,
    id: string,
    userId: string,
    role: UserRole,
  ) {
    const listing = await manager
      .getRepository(CropListing)
      .findOne({
        where: { id },
        lock: {
          mode: 'pessimistic_write',
        },
      });

    if (!listing) {
      throw new NotFoundException(
        'Crop listing not found',
      );
    }

    const farmer = await manager
      .getRepository(FarmerProfile)
      .findOne({
        where: {
          id: listing.farmerId,
        },
        lock: {
          mode: 'pessimistic_read',
        },
      });

    if (!farmer) {
      throw new NotFoundException(
        'Farmer profile not found',
      );
    }

    if (
      role !== UserRole.ADMIN &&
      (
        role !== UserRole.FARMER ||
        farmer.userId !== userId
      )
    ) {
      throw new ForbiddenException(
        'You cannot modify another farmer listing',
      );
    }

    return { listing, farmer };
  }

  // Update crop listing and protect existing stock
  async updateListing(
    id: string,
    dto: UpdateListingDto,
    userId: string,
    role: UserRole,
  ) {
    return this.dataSource.transaction(
      async (manager) => {
        const { listing, farmer } =
          await this.getEditableListing(
            manager,
            id,
            userId,
            role,
          );

        if (
          role !== UserRole.ADMIN &&
          farmer.verificationStatus !==
            VerificationStatus.APPROVED
        ) {
          throw new ForbiddenException(
            'Approved farmer profile required',
          );
        }

        if (listing.status === ListingStatus.INACTIVE) {
          throw new ConflictException(
            'Inactive listings cannot be updated',
          );
        }

        const previousState = JSON.stringify(listing);

        if (dto.title !== undefined) {
          listing.title = dto.title.trim();
        }

        if (dto.description !== undefined) {
          listing.description = dto.description.trim();
        }

        if (dto.location !== undefined) {
          listing.location = dto.location.trim();
        }

        if (dto.pricePerUnit !== undefined) {
          listing.pricePerUnit =
            dto.pricePerUnit.toFixed(2);
        }

        if (dto.qualityGrade !== undefined) {
          listing.qualityGrade = dto.qualityGrade;
        }

        if (dto.harvestDate !== undefined) {
          listing.harvestDate = dto.harvestDate;
        }

        if (dto.availableFrom !== undefined) {
          listing.availableFrom = dto.availableFrom;
        }

        if (dto.availableUntil !== undefined) {
          listing.availableUntil = dto.availableUntil;
        }

        if (
          listing.availableUntil < listing.availableFrom
        ) {
          throw new BadRequestException(
            'Invalid availability date range',
          );
        }

        if (
          listing.harvestDate &&
          listing.harvestDate > listing.availableFrom
        ) {
          throw new BadRequestException(
            'Harvest date cannot be after availability date',
          );
        }

        // Protect reserved or already sold stock
        if (dto.quantityListed !== undefined) {
          const committedQuantity =
            listing.quantityListed -
            listing.quantityAvailable;

          if (dto.quantityListed < committedQuantity) {
            throw new BadRequestException(
              `Quantity cannot be below committed stock of ${committedQuantity}`,
            );
          }

          listing.quantityListed = dto.quantityListed;

          listing.quantityAvailable =
            dto.quantityListed - committedQuantity;

          listing.status =
            listing.quantityAvailable === 0
              ? ListingStatus.SOLD_OUT
              : ListingStatus.ACTIVE;
        }

        if (JSON.stringify(listing) === previousState) {
          throw new BadRequestException(
            'No changes were provided',
          );
        }

        const saved = await manager
          .getRepository(CropListing)
          .save(listing);

        await this.auditService.record(
          manager,
          userId,
          'UPDATE',
          'crop_listings',
          saved.id,
          'Crop listing updated',
        );

        return {
          success: true,
          message: 'Crop listing updated successfully',
          data: saved,
        };
      },
    );
  }

  // Deactivate listing without deleting history
  async deactivateListing(
    id: string,
    userId: string,
    role: UserRole,
  ) {
    return this.dataSource.transaction(
      async (manager) => {
        const { listing } =
          await this.getEditableListing(
            manager,
            id,
            userId,
            role,
          );

        if (listing.status === ListingStatus.INACTIVE) {
          throw new ConflictException(
            'Listing is already inactive',
          );
        }

        listing.status = ListingStatus.INACTIVE;

        await manager
          .getRepository(CropListing)
          .save(listing);

        await this.auditService.record(
          manager,
          userId,
          'DELETE',
          'crop_listings',
          listing.id,
          'Crop listing deactivated',
        );

        return {
          success: true,
          message: 'Crop listing deactivated successfully',
          id: listing.id,
        };
      },
    );
  }
}