import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  AuditService,
} from '../audit-logs/audit.service.js';

import {
  CropCategory,
} from '../crop-categories/entities/crop-category.entity.js';

import {
  MarketPrice,
} from './entities/market-price.entity.js';

import type {
  CreateMarketPriceDto,
  MarketPriceQueryDto,
} from './dto/market-price.dto.js';

@Injectable()
export class MarketPricesService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  // 1. Create a new market price record
  async create(
    uid: string,
    dto: CreateMarketPriceDto,
  ) {
    return this.db.transaction(async (m) => {

      // Verify crop category
      const category = await m.findOneBy(
        CropCategory,
        {
          id: dto.categoryId,
          active: true,
        },
      );

      if (!category) {
        throw new NotFoundException(
          'Active crop category not found',
        );
      }

      // Get current date in Pakistan
      const rows = await m.query(`
        SELECT to_char(
          clock_timestamp() AT TIME ZONE 'Asia/Karachi',
          'YYYY-MM-DD'
        ) AS today
      `) as { today: string }[];

      const today = rows[0]!.today;

      // Prevent future market price records
      if (dto.priceDate > today) {
        throw new BadRequestException(
          'Market price date cannot be in the future',
        );
      }

      // Create price record
      const record = m.create(MarketPrice, {
        categoryId: dto.categoryId,
        cropName: dto.cropName.trim(),
        marketName: dto.marketName.trim(),
        city: dto.city.trim(),
        unit: dto.unit.trim().toUpperCase(),
        qualityGrade:
          dto.qualityGrade.trim().toUpperCase(),
        price: dto.price,
        priceDate: dto.priceDate,
        source: dto.source.trim(),
        createdBy: uid,
      });

      // Save record in PostgreSQL
      const saved = await m.save(record);

      // Maintain audit log
      await this.audit.record(
        m,
        uid,
        'CREATE',
        'market_prices',
        saved.id,
        'Market price recorded for ' + saved.cropName,
      );

      return saved;
    });
  }

  // 2. Apply common search filters
  private filtered(dto: MarketPriceQueryDto) {
    const query = this.db
      .getRepository(MarketPrice)
      .createQueryBuilder('p');

    // Validate date range
    if (
      dto.fromDate &&
      dto.toDate &&
      dto.fromDate > dto.toDate
    ) {
      throw new BadRequestException(
        'Start date cannot be after end date',
      );
    }

    // Filter by crop name
    if (dto.cropName) {
      query.andWhere(
        'LOWER(p.cropName) = LOWER(:cropName)',
        {
          cropName: dto.cropName.trim(),
        },
      );
    }

    // Filter by city
    if (dto.city) {
      query.andWhere(
        'LOWER(p.city) = LOWER(:city)',
        {
          city: dto.city.trim(),
        },
      );
    }

    // Filter by measurement unit
    if (dto.unit) {
      query.andWhere(
        'p.unit = :unit',
        {
          unit: dto.unit.trim().toUpperCase(),
        },
      );
    }

    // Filter by quality grade
    if (dto.qualityGrade) {
      query.andWhere(
        'p.qualityGrade = :grade',
        {
          grade: dto.qualityGrade.trim().toUpperCase(),
        },
      );
    }

    // Filter by starting date
    if (dto.fromDate) {
      query.andWhere(
        'p.priceDate >= :fromDate',
        {
          fromDate: dto.fromDate,
        },
      );
    }

    // Filter by ending date
    if (dto.toDate) {
      query.andWhere(
        'p.priceDate <= :toDate',
        {
          toDate: dto.toDate,
        },
      );
    }

    return query;
  }

  // 3. Retrieve market price records
  async list(dto: MarketPriceQueryDto) {
    return this.filtered(dto)
      .orderBy('p.priceDate', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .take(100)
      .getMany();
  }

  // 4. Calculate price statistics
  async statistics(dto: MarketPriceQueryDto) {
    return this.filtered(dto)
      .select('LOWER(p.cropName)', 'cropName')
      .addSelect('p.unit', 'unit')
      .addSelect(
        'p.qualityGrade',
        'qualityGrade',
      )
      .addSelect(
        'MIN(p.price)',
        'minimumPrice',
      )
      .addSelect(
        'MAX(p.price)',
        'maximumPrice',
      )
      .addSelect(
        'ROUND(AVG(p.price), 2)',
        'averagePrice',
      )
      .addSelect(
        'COUNT(*)::int',
        'totalRecords',
      )
      .groupBy('LOWER(p.cropName)')
      .addGroupBy('p.categoryId')
      .addGroupBy('p.unit')
      .addGroupBy('p.qualityGrade')
      .orderBy('LOWER(p.cropName)', 'ASC')
      .getRawMany();
  }

  // 5. Compare prices across cities
  async compare(dto: MarketPriceQueryDto) {
    if (!dto.cropName) {
      throw new BadRequestException(
        'Crop name is required for comparison',
      );
    }

    return this.filtered(dto)
      .select('LOWER(p.city)', 'city')
      .addSelect(
        'LOWER(p.cropName)',
        'cropName',
      )
      .addSelect('p.unit', 'unit')
      .addSelect(
        'p.qualityGrade',
        'qualityGrade',
      )
      .addSelect(
        'ROUND(AVG(p.price), 2)',
        'averagePrice',
      )
      .addSelect(
        'MIN(p.price)',
        'minimumPrice',
      )
      .addSelect(
        'MAX(p.price)',
        'maximumPrice',
      )
      .addSelect(
        'COUNT(*)::int',
        'totalRecords',
      )
      .groupBy('LOWER(p.city)')
      .addGroupBy('LOWER(p.cropName)')
      .addGroupBy('p.categoryId')
      .addGroupBy('p.unit')
      .addGroupBy('p.qualityGrade')
      .orderBy('AVG(p.price)', 'ASC')
      .getRawMany();
  }

  // 6. Historical market price trends
  async trends(dto: MarketPriceQueryDto) {
    if (!dto.cropName) {
      throw new BadRequestException(
        'Crop name is required for price trends',
      );
    }

    return this.filtered(dto)
      .select('p.priceDate', 'date')
      .addSelect(
        'LOWER(p.cropName)',
        'cropName',
      )
      .addSelect('LOWER(p.city)', 'city')
      .addSelect('p.unit', 'unit')
      .addSelect(
        'p.qualityGrade',
        'qualityGrade',
      )
      .addSelect(
        'ROUND(AVG(p.price), 2)',
        'averagePrice',
      )
      .addSelect(
        'MIN(p.price)',
        'minimumPrice',
      )
      .addSelect(
        'MAX(p.price)',
        'maximumPrice',
      )
      .addSelect(
        'COUNT(*)::int',
        'totalRecords',
      )
      .groupBy('p.priceDate')
      .addGroupBy('LOWER(p.cropName)')
      .addGroupBy('LOWER(p.city)')
      .addGroupBy('p.categoryId')
      .addGroupBy('p.unit')
      .addGroupBy('p.qualityGrade')
      .orderBy('p.priceDate', 'ASC')
      .getRawMany();
  }
}