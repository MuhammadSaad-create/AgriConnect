import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AuthGuard } from '@nestjs/passport';

import type { Request } from 'express';

import { UserRole } from
  '../common/enums/user-role.enum.js';

import { Roles } from
  '../common/decorators/roles.decorator.js';

import { RolesGuard } from
  '../common/guards/roles.guard.js';

import { MarketplaceService } from
  './marketplace.service.js';

import { SearchListingsDto } from
  './dto/search-listings.dto.js';

import { UpdateListingDto } from
  './dto/update-listing.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    role: UserRole;
  };
}

@ApiTags('Marketplace')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('crop-listings')
export class MarketplaceController {
  constructor(
    private readonly marketplaceService:
      MarketplaceService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Browse, search and filter crop listings',
  })
  searchListings(
    @Query() dto: SearchListingsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.marketplaceService.searchListings(
      dto,
      request.user.id,
      request.user.role,
    );
  }

  @Get('mine')
  @Roles(UserRole.FARMER)
  @ApiOperation({
    summary: 'View my crop listings — Farmer only',
  })
  myListings(
    @Query() dto: SearchListingsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.marketplaceService.searchListings(
      dto,
      request.user.id,
      request.user.role,
      true,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get crop listing details',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.marketplaceService.findOne(
      id,
      request.user.id,
      request.user.role,
    );
  }

  @Patch(':id')
  @Roles(UserRole.FARMER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update crop listing — Owner or Admin',
  })
  updateListing(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateListingDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.marketplaceService.updateListing(
      id,
      dto,
      request.user.id,
      request.user.role,
    );
  }

  @Delete(':id')
  @Roles(UserRole.FARMER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate crop listing — Owner or Admin',
  })
  deactivateListing(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.marketplaceService.deactivateListing(
      id,
      request.user.id,
      request.user.role,
    );
  }
}