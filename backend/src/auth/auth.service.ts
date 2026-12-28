import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service.js';

import { RegisterDto } from './dto/register.dto.js';

import { LoginDto } from './dto/login.dto.js';

import { UserStatus } from '../common/enums/user-status.enum.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // Register a new user
  async register(registerDto: RegisterDto) {
    return this.usersService.create(registerDto);
  }

  // Authenticate an existing user
  async login(loginDto: LoginDto) {
    // Step 1: Find user by email
    const user = await this.usersService.findByEmail(
      loginDto.email,
    );

    if (
      !user ||
      Buffer.byteLength(loginDto.password, 'utf8') > 72
    ) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    // Step 2: Verify password
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    // Step 3: Verify account status
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(
        'Account is not active. Please contact the administrator.',
      );
    }

    // Step 4: Prepare JWT payload
    const payload = {
  sub: user.id,
  role: user.role,
  sessionVersion: user.sessionVersion,
  };

    // Step 5: Generate JWT access token
    const accessToken =
      await this.jwtService.signAsync(payload);

    // Step 6: Update last login timestamp
    await this.usersService.updateLastLogin(user.id);

    // Step 7: Return authentication response
    return {
      success: true,

      message: 'Login successful',

      accessToken,

      tokenType: 'Bearer',

      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  }
  async logout(userId: string) {
  return this.usersService.logout(userId);
}
}