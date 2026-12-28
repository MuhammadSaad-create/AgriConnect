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
  RecordPaymentDto,
} from './dto/payments.dto.js';

import {
  PaymentsService,
} from './payments.service.js';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly service: PaymentsService,
  ) {}

  @Post(':id')
  @Roles(UserRole.BUYER)
  report(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordPaymentDto,
  ) {
    return this.service.report(
      req.user.id,
      id,
      dto,
    );
  }

  @Patch(':id/confirm')
  @Roles(UserRole.FARMER)
  confirm(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.confirm(
      req.user.id,
      id,
    );
  }

  @Get('history')
  @Roles(UserRole.BUYER, UserRole.FARMER)
  history(
    @Req() req: { user: { id: string } },
  ) {
    return this.service.history(req.user.id);
  }
}