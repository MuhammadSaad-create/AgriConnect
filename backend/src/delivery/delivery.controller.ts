import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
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
  EvidenceDto,
} from './dto/delivery.dto.js';

import {
  DeliveryService,
} from './delivery.service.js';

@ApiTags('Delivery')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('delivery')
export class DeliveryController {
  constructor(
    private readonly service: DeliveryService,
  ) {}

  // 1. Transporter confirms crop pickup
  @Patch(':id/pickup')
  @Roles(UserRole.TRANSPORTER)
  pickup(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.pickup(
      req.user.id,
      id,
    );
  }

  // 2. Transporter submits delivery evidence
  @Post(':id/deliver')
  @Roles(UserRole.TRANSPORTER)
  deliver(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EvidenceDto,
  ) {
    return this.service.deliver(
      req.user.id,
      id,
      dto,
    );
  }

  // 3. Buyer confirms receiving products
  @Patch(':id/confirm')
  @Roles(UserRole.BUYER)
  confirm(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.confirm(
      req.user.id,
      id,
    );
  }
}