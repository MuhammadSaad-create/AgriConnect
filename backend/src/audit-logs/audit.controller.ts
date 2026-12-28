import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';

import { AuthGuard } from '@nestjs/passport';

import { AuditService } from './audit.service.js';

import {
  RolesGuard,
} from '../common/guards/roles.guard.js';

import {
  Roles,
} from '../common/decorators/roles.decorator.js';

import {
  UserRole,
} from '../common/enums/user-role.enum.js';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('audit-logs')
export class AuditController {
  constructor(
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'View activity logs — Admin only',
  })

  @ApiQuery({
    name: 'entity',
    required: false,
    example: 'users',
  })

  @ApiQuery({
    name: 'action',
    required: false,
    example: 'UPDATE',
  })

  findAll(
    @Query('entity') entity?: string,
    @Query('action') action?: string,
  ) {
    return this.auditService.findAll(
      entity,
      action,
    );
  }
}