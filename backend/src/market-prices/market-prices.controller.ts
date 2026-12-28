import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  Roles,
} from '../common/decorators/roles.decorator.js';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  CreateMarketPriceDto,
  MarketPriceQueryDto,
} from './dto/market-price.dto.js';

import {
  MarketPricesService,
} from './market-prices.service.js';

@ApiTags('Market Prices')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('market-prices')
export class MarketPricesController {
  constructor(
    private readonly service: MarketPricesService,
  ) {}

  // 1. Admin adds a market price
  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Add a new market price record',
  })
  create(
    @Req() req: { user: { id: string } },
    @Body() dto: CreateMarketPriceDto,
  ) {
    return this.service.create(
      req.user.id,
      dto,
    );
  }

  // 2. Search and filter market prices
  @Get()
  @Roles(
    UserRole.ADMIN,
    UserRole.FARMER,
    UserRole.BUYER,
  )
  @ApiOperation({
    summary: 'Search and filter market prices',
  })
  list(
    @Query() dto: MarketPriceQueryDto,
  ) {
    return this.service.list(dto);
  }

  // 3. Retrieve market price statistics
  @Get('statistics')
  @Roles(
    UserRole.ADMIN,
    UserRole.FARMER,
    UserRole.BUYER,
  )
  @ApiOperation({
    summary: 'View minimum, maximum and average prices',
  })
  statistics(
    @Query() dto: MarketPriceQueryDto,
  ) {
    return this.service.statistics(dto);
  }

  // 4. Compare prices across cities
  @Get('compare')
  @Roles(
    UserRole.ADMIN,
    UserRole.FARMER,
    UserRole.BUYER,
  )
  @ApiOperation({
    summary: 'Compare crop prices across cities',
  })
  compare(
    @Query() dto: MarketPriceQueryDto,
  ) {
    return this.service.compare(dto);
  }

  // 5. Retrieve historical price trends
  @Get('trends')
  @Roles(
    UserRole.ADMIN,
    UserRole.FARMER,
    UserRole.BUYER,
  )
  @ApiOperation({
    summary: 'View historical crop price trends',
  })
  trends(
    @Query() dto: MarketPriceQueryDto,
  ) {
    return this.service.trends(dto);
  }
}