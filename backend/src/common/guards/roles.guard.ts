import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import {
  ROLES_KEY,
} from '../decorators/roles.decorator.js';

import { UserRole } from '../enums/user-role.enum.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // Retrieve required roles
    const requiredRoles =
      this.reflector.getAllAndOverride<UserRole[]>(
        ROLES_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ],
      );

    // Allow access when no specific role is required
    if (!requiredRoles?.length) {
      return true;
    }

    // Retrieve authenticated user
    const request = context
      .switchToHttp()
      .getRequest<{
        user?: {
          id: string;
          role: UserRole;
        };
      }>();

    const user = request.user;

    // Verify user permissions
    if (
      !user ||
      !requiredRoles.includes(user.role)
    ) {
      throw new ForbiddenException(
        'You do not have permission to perform this action',
      );
    }

    return true;
  }
}