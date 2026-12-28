import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { BuyersService } from './buyers.service.js';
import { OrdersService, type Actor } from './orders.service.js';
import { CreateBuyerProfileDto } from './dto/create-buyer-profile.dto.js';
import { AdvanceOrderDto, CreateOrderDto, DecisionDto, OrderPageDto } from './dto/order.dto.js';
import { OrderStatus } from './entities/order.entity.js';

type AuthRequest = { user: Actor };

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly buyers: BuyersService,
    private readonly orders: OrdersService,
  ) {}

  @Post('buyer-profile')
  @Roles(UserRole.BUYER)
  @ApiOperation({ summary: 'Create my buyer profile' })
  createProfile(@Req() req: AuthRequest, @Body() dto: CreateBuyerProfileDto) {
    return this.buyers.create(req.user.id, dto);
  }

  @Get('buyer-profile/me')
  @Roles(UserRole.BUYER)
  @ApiOperation({ summary: 'View my buyer profile' })
  profile(@Req() req: AuthRequest) {
    return this.buyers.mine(req.user.id);
  }

  @Post()
  @Roles(UserRole.BUYER)
  @ApiOperation({ summary: 'Request a crop and reserve stock' })
  place(@Req() req: AuthRequest, @Body() dto: CreateOrderDto) {
    return this.orders.place(req.user, dto);
  }

  @Get()
  @Roles(UserRole.BUYER, UserRole.FARMER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List orders I can access' })
  list(@Req() req: AuthRequest, @Query() dto: OrderPageDto) {
    return this.orders.list(req.user, dto);
  }

  @Get(':id')
  @Roles(UserRole.BUYER, UserRole.FARMER, UserRole.ADMIN)
  @ApiOperation({ summary: 'View order items and status history' })
  detail(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.detail(req.user, id);
  }

  @Patch(':id/decision')
  @Roles(UserRole.FARMER)
  @ApiOperation({ summary: 'Accept or reject my farm’s request' })
  decision(
    @Req() req: AuthRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecisionDto,
  ) {
    return this.orders.change(req.user, id, dto.decision);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.BUYER)
  @ApiOperation({ summary: 'Cancel my pending request and release stock' })
  cancel(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.change(req.user, id, OrderStatus.CANCELLED);
  }

  @Patch(':id/status')
  @Roles(UserRole.FARMER)
  @ApiOperation({ summary: 'Start processing or mark ready for pickup' })
  advance(
    @Req() req: AuthRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdvanceOrderDto,
  ) {
    return this.orders.change(req.user, id, dto.status);
  }
}
