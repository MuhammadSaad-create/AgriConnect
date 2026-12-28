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
  OpenDisputeDto,
  ResolveDisputeDto,
} from './dto/disputes.dto.js';

import {
  DisputesService,
} from './disputes.service.js';

@ApiTags('Disputes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('disputes')
export class DisputesController {
  constructor(
    private readonly service: DisputesService,
  ) {}

  // 1. Buyer submits a complaint
  @Post(':id')
  @Roles(UserRole.BUYER)
  open(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: OpenDisputeDto,
  ) {
    return this.service.open(
      req.user.id,
      id,
      dto,
    );
  }

  // 2. Admin views pending complaints
  @Get('queue')
  @Roles(UserRole.ADMIN)
  queue(
    @Req() req: { user: { id: string } },
  ) {
    return this.service.queue(req.user.id);
  }

  // 3. Admin resolves a complaint
  @Patch(':id/resolve')
  @Roles(UserRole.ADMIN)
  resolve(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveDisputeDto,
  ) {
    return this.service.resolve(
      req.user.id,
      id,
      dto,
    );
  }

  // 4. Buyer views complaint details
  @Get(':id')
  @Roles(UserRole.BUYER)
  detail(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.detail(
      req.user.id,
      id,
    );
  }
}