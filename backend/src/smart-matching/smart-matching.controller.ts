import {
  Body,
  Controller,
  Post,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiResponse,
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
  SmartMatchingDto,
} from './dto/smart-matching.dto.js';

import {
  SmartMatchingService,
} from './smart-matching.service.js';

@ApiTags('Smart Matching')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('smart-matching')
export class SmartMatchingController {
  constructor(
    private readonly service: SmartMatchingService,
  ) {}

  // Generate personalized crop recommendations
  @Post('recommend')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.BUYER)

  @ApiOperation({
    summary: 'Get smart crop recommendations',
    description:
      'Recommend suitable crop listings based on price, location, quantity and quality preferences.',
  })

  @ApiResponse({
    status: 200,
    description:
      'Recommendations generated successfully',
  })

  @ApiResponse({
    status: 400,
    description:
      'Invalid buyer requirements',
  })

  @ApiResponse({
    status: 401,
    description:
      'Authentication required',
  })

  @ApiResponse({
    status: 403,
    description:
      'Only buyers can access recommendations',
  })

  recommend(
    @Body() dto: SmartMatchingDto,
  ) {
    return this.service.recommend(dto);
  }
}