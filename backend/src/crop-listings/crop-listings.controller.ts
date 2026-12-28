import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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

import { Roles } from
  '../common/decorators/roles.decorator.js';

import { RolesGuard } from
  '../common/guards/roles.guard.js';

import { UserRole } from
  '../common/enums/user-role.enum.js';

import { CropListingsService } from
  './crop-listings.service.js';

import {
  CreateFarmerProfileDto,
  CreateCropListingDto,
  VerifyFarmerDto,
} from './dto/create-listing.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    role: UserRole;
  };
}

@ApiTags('Crop Listings')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('crop-listings')
export class CropListingsController {
  constructor(
    private readonly cropListingsService:
      CropListingsService,
  ) {}

  @Post('farmer-profile')
  @Roles(UserRole.FARMER)
  @ApiOperation({
    summary: 'Create farmer profile',
  })
  createFarmerProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateFarmerProfileDto,
  ) {
    return this.cropListingsService.createFarmerProfile(
      request.user.id,
      dto,
    );
  }

  @Get('farmer-profile/me')
  @Roles(UserRole.FARMER)
  @ApiOperation({
    summary: 'View my farmer profile',
  })
  getMyFarmerProfile(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.cropListingsService.getMyFarmerProfile(
      request.user.id,
    );
  }

  @Get('farmer-profiles')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'View farmer profiles — Admin only',
  })
  getFarmerProfiles() {
    return this.cropListingsService.getFarmerProfiles();
  }

  @Patch('farmer-profiles/:id/verify')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Approve or reject farmer — Admin only',
  })
  verifyFarmer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerifyFarmerDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.cropListingsService.verifyFarmer(
      id,
      dto,
      request.user.id,
    );
  }

  @Post()
  @Roles(UserRole.FARMER)
  @ApiOperation({
    summary: 'Create crop listing — Verified farmer',
  })
  createListing(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateCropListingDto,
  ) {
    return this.cropListingsService.createListing(
      request.user.id,
      dto,
    );
  }
}