import {
  Injectable,
} from '@nestjs/common';

import {
  DataSource,
} from 'typeorm';

import {
  CropListing,
  ListingStatus,
} from '../crop-listings/entities/crop-listing.entity.js';

import {
  FarmerProfile,
  VerificationStatus,
} from '../crop-listings/entities/farmer-profile.entity.js';

import {
  CropCategory,
} from '../crop-categories/entities/crop-category.entity.js';

import {
  User,
} from '../users/entities/user.entity.js';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

import {
  UserStatus,
} from '../common/enums/user-status.enum.js';

import type {
  SmartMatchingDto,
} from './dto/smart-matching.dto.js';

@Injectable()
export class SmartMatchingService {
  constructor(
    private readonly db: DataSource,
  ) {}

  // Main recommendation function
  async recommend(dto: SmartMatchingDto) {

    // Step 1: Build crop listing query
    const query = this.db
      .getRepository(CropListing)
      .createQueryBuilder('crop')

      // Join farmer profiles
      .innerJoin(
        FarmerProfile,
        'farmer',
        'farmer.id = crop.farmerId',
      )

      // Join user accounts
      .innerJoin(
        User,
        'seller',
        'seller.id = farmer.userId',
      )

      // Join crop categories
      .innerJoin(
        CropCategory,
        'category',
        'category.id = crop.categoryId',
      )

      // Allow only active listings
      .where(
        'crop.status = :status',
        {
          status: ListingStatus.ACTIVE,
        },
      )

      // Allow only verified farmers
      .andWhere(
        'farmer.verificationStatus = :verified',
        {
          verified: VerificationStatus.APPROVED,
        },
      )

      // Allow only active farmer accounts
      .andWhere(
        'seller.status = :active',
        {
          active: UserStatus.ACTIVE,
        },
      )

      .andWhere(
        'seller.role = :role',
        {
          role: UserRole.FARMER,
        },
      )

      // Check active crop category
      .andWhere('category.active = true')

      // Match crop name
      .andWhere(
        'POSITION(LOWER(:cropName) IN LOWER(crop.title)) > 0',
        {
          cropName: dto.cropName.trim(),
        },
      )

      // Check available quantity
      .andWhere(
        'crop.quantityAvailable >= :quantity',
        {
          quantity: dto.quantity,
        },
      )

      // Match measurement unit
      .andWhere(
        'UPPER(crop.unit) = :unit',
        {
          unit: dto.unit.trim().toUpperCase(),
        },
      )

      // Check availability dates
      .andWhere(`
        (CURRENT_TIMESTAMP AT TIME ZONE
        'Asia/Karachi')::date
        BETWEEN crop.availableFrom
        AND crop.availableUntil
      `);

    // Step 2: Apply maximum price filter
    if (dto.maxPrice !== undefined) {
      query.andWhere(
        'crop.pricePerUnit <= :maxPrice',
        {
          maxPrice: dto.maxPrice,
        },
      );
    }

    // Step 3: Retrieve eligible listings
    const listings = await query.getMany();

    // Return empty result if no matches exist
    if (listings.length === 0) {
      return {
        message: 'No suitable crop listings found',
        totalMatches: 0,
        recommendations: [],
      };
    }

    // Step 4: Find lowest eligible price
    const minimumPrice = listings.reduce(
      (lowest, crop) =>
        Math.min(
          lowest,
          Number(crop.pricePerUnit),
        ),
      Infinity,
    );

    // Step 5: Calculate recommendation scores
    const recommendations = listings.map((crop) => {

      let priceScore = 0;
      let locationScore = 0;
      let qualityScore = 0;
      let quantityScore = 0;

      const reasons: string[] = [];

      const price = Number(crop.pricePerUnit);

      // Price score: maximum 40 points
      if (price === minimumPrice) {
        priceScore = 40;

        reasons.push(
          'Lowest available price',
        );
      } else if (price > 0) {
        priceScore =
          (minimumPrice / price) * 40;
      }

      // Location score: maximum 30 points
      if (dto.location) {
        const preferredLocation =
          dto.location.trim().toLowerCase();

        const cropLocation =
          (crop.location ?? '').toLowerCase();

        if (
          cropLocation.includes(preferredLocation)
        ) {
          locationScore = 30;

          reasons.push(
            'Preferred location matched',
          );
        }
      }

      // Quality score: maximum 20 points
      if (dto.qualityGrade) {
        const preferredGrade =
          dto.qualityGrade.trim().toUpperCase();

        const cropGrade =
          crop.qualityGrade.toUpperCase();

        if (cropGrade === preferredGrade) {
          qualityScore = 20;

          reasons.push(
            'Preferred quality grade matched',
          );
        }
      }

      // Quantity score: maximum 10 points
      if (
        crop.quantityAvailable >= dto.quantity
      ) {
        quantityScore = 10;

        reasons.push(
          'Required quantity available',
        );
      }

      // Calculate applicable maximum score
      const maximumScore =
        40 +
        10 +
        (dto.location ? 30 : 0) +
        (dto.qualityGrade ? 20 : 0);

      // Calculate total weighted score
      const earnedScore =
        priceScore +
        locationScore +
        qualityScore +
        quantityScore;

      // Normalize score to 100
      const matchScore = Number(
        (
          (earnedScore / maximumScore) * 100
        ).toFixed(2),
      );

      // Calculate estimated purchase cost
      const estimatedCost = Number(
        (price * dto.quantity).toFixed(2),
      );

      return {
        listingId: crop.id,

        cropName: crop.title,

        farmerId: crop.farmerId,

        location: crop.location,

        unit: crop.unit,

        qualityGrade: crop.qualityGrade,

        pricePerUnit: price,

        quantityAvailable:
          crop.quantityAvailable,

        requestedQuantity:
          dto.quantity,

        estimatedCost,

        availableUntil:
          crop.availableUntil,

        matchScore,

        scoreBreakdown: {
          price: Number(
            priceScore.toFixed(2),
          ),
          location: locationScore,
          quality: qualityScore,
          quantity: quantityScore,
          maximumApplicableScore:
            maximumScore,
        },

        reasons,
      };
    });

    // Step 6: Rank recommendations
    recommendations.sort((a, b) => {
      return (
        b.matchScore - a.matchScore ||
        a.pricePerUnit - b.pricePerUnit ||
        a.listingId.localeCompare(b.listingId)
      );
    });

    // Step 7: Return best recommendations
    return {
      message: 'Recommendations generated successfully',

      totalMatches: recommendations.length,

      returnedMatches: Math.min(
        dto.limit,
        recommendations.length,
      ),

      recommendations: recommendations.slice(
        0,
        dto.limit,
      ),
    };
  }
}