import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiBearerAuth,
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
  ReportsService,
} from './reports.service.js';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly service: ReportsService,
  ) {}

  // 1. Retrieve order statistics
  @Get('orders')
  @Roles(UserRole.ADMIN)
  orders() {
    return this.service.orders();
  }

  // 2. Retrieve confirmed payment statistics
  @Get('payments')
  @Roles(UserRole.ADMIN)
  payments() {
    return this.service.payments();
  }

  // 3. Retrieve transportation statistics
  @Get('logistics')
  @Roles(UserRole.ADMIN)
  logistics() {
    return this.service.logistics();
  }

  // 4. Retrieve crop price analytics
  @Get('prices')
  @Roles(UserRole.ADMIN)
  prices() {
    return this.service.prices();
  }
}