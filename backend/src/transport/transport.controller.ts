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
  DriverDto,
  BookingDto,
} from './dto/transport.dto.js';

import {
  TransportService,
} from './transport.service.js';

@ApiTags('Transport')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('transport')
export class TransportController {
  constructor(
    private readonly service: TransportService,
  ) {}

  // 1. Register transporter vehicle
  @Post('profile')
  @Roles(UserRole.TRANSPORTER)
  register(
    @Req() req: { user: { id: string } },
    @Body() dto: DriverDto,
  ) {
    return this.service.register(
      req.user.id,
      dto,
    );
  }

  // 2. Farmer requests transportation
  @Post('orders/:id')
  @Roles(UserRole.FARMER)
  request(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BookingDto,
  ) {
    return this.service.request(
      req.user.id,
      id,
      dto,
    );
  }

  // 3. View available transportation jobs
  @Get('jobs')
  @Roles(UserRole.TRANSPORTER)
  jobs(
    @Req() req: { user: { id: string } },
  ) {
    return this.service.jobs(req.user.id);
  }

  // 4. Accept a transportation job
  @Patch('jobs/:id/claim')
  @Roles(UserRole.TRANSPORTER)
  claim(
    @Req() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.claim(
      req.user.id,
      id,
    );
  }

  // 5. View assigned transportation jobs
  @Get('mine')
  @Roles(UserRole.TRANSPORTER)
  mine(
    @Req() req: { user: { id: string } },
  ) {
    return this.service.mine(req.user.id);
  }
}