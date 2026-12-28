import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { AuthGuard } from '@nestjs/passport';

import type { Request } from 'express';

import {
  CropCategoriesService,
} from './crop-categories.service.js';

import {
  CreateCropCategoryDto,
} from './dto/create-crop-category.dto.js';

import {
  UpdateCropCategoryDto,
} from './dto/update-crop-category.dto.js';

import {
  Roles,
} from '../common/decorators/roles.decorator.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: UserRole;
  };
}

@ApiTags('Crop Categories')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('crop-categories')
export class CropCategoriesController {
  constructor(
    private readonly categoriesService:
      CropCategoriesService,
  ) {}

  // Create category
  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create crop category — Admin only',
  })
  create(
    @Body() dto: CreateCropCategoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.categoriesService.create(
      dto,
      request.user.id,
    );
  }

  // View categories
  @Get()
  @ApiOperation({
    summary: 'Get crop categories',
  })
  findAll(
    @Req() request: AuthenticatedRequest,
  ) {
    const isAdmin =
      request.user.role === UserRole.ADMIN;

    return this.categoriesService.findAll(
      isAdmin,
    );
  }

  // View category by ID
  @Get(':id')
  @ApiOperation({
    summary: 'Get crop category by ID',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    const isAdmin =
      request.user.role === UserRole.ADMIN;

    return this.categoriesService.findOne(
      id,
      isAdmin,
    );
  }

  // Update category
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update crop category — Admin only',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCropCategoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.categoriesService.update(
      id,
      dto,
      request.user.id,
    );
  }

  // Deactivate category
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate crop category — Admin only',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.categoriesService.remove(
      id,
      request.user.id,
    );
  }
}