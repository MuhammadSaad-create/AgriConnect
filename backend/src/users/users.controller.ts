import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { AuthGuard } from '@nestjs/passport';

import type { Request } from 'express';

import { UsersService } from './users.service.js';

import {
  UpdateUserDto,
} from './dto/update-user.dto.js';

import {
  UpdateUserStatusDto,
} from './dto/update-user-status.dto.js';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

import {
  Roles,
} from '../common/decorators/roles.decorator.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: UserRole;
  };
}

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // Get personal profile
  @Get('me')
  @ApiOperation({
    summary: 'Get my profile',
  })
  getProfile(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findById(
      request.user.id,
    );
  }

  // Update personal profile
  @Patch('me')
  @ApiOperation({
    summary: 'Update my profile',
  })
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateProfile(
      request.user.id,
      dto,
    );
  }

  // Get all users
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get all users — Admin only',
  })
  findAll() {
    return this.usersService.findAll();
  }

  // Get specific user
  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get user by ID — Admin only',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.usersService.findById(id);
  }

  // Update account status with audit logging
  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update account status — Admin only',
  })
  updateStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateStatus(
      id,
      dto.status,
      request.user.id,
    );
  }
}