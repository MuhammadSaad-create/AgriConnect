import {
  Controller,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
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
  NotificationsService,
} from './notifications.service.js';

// Authenticated user information
type AuthRequest = {
  user: {
    id: string;
    role: UserRole;
  };
};

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly service: NotificationsService,
  ) {}

  // Retrieve role-based notifications
  @Get()
  @Roles(
    UserRole.ADMIN,
    UserRole.FARMER,
    UserRole.BUYER,
    UserRole.TRANSPORTER,
  )

  @ApiOperation({
    summary: 'Get personalized notifications',
    description:
      'Retrieve notifications and urgency alerts according to the authenticated user role.',
  })

  @ApiResponse({
    status: 200,
    description:
      'Notifications retrieved successfully',
  })

  @ApiResponse({
    status: 401,
    description:
      'Authentication required',
  })

  @ApiResponse({
    status: 403,
    description:
      'Unauthorized user role',
  })

  getNotifications(
    @Req() req: AuthRequest,
  ) {
    return this.service.getNotifications(
      req.user.id,
      req.user.role,
    );
  }
}