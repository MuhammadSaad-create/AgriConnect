import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  QueryFailedError,
} from 'typeorm';

import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity.js';

import { CreateUserDto } from './dto/create-user.dto.js';

import { UpdateUserDto } from './dto/update-user.dto.js';

import { UserStatus } from '../common/enums/user-status.enum.js';

import { UserRole } from '../common/enums/user-role.enum.js';

import {
  AuditService,
} from '../audit-logs/audit.service.js';

@Injectable()
export class UsersService {
  constructor(
  @InjectRepository(User)
  private readonly userRepository: Repository<User>,

  private readonly auditService: AuditService,
) {}

  // Create a new user
  async create(createUserDto: CreateUserDto) {
    const email = createUserDto.email.trim().toLowerCase();

    const allowedRoles: UserRole[] = [
      UserRole.FARMER,
      UserRole.BUYER,
      UserRole.TRANSPORTER,
    ];

    if (!allowedRoles.includes(createUserDto.role)) {
      throw new ForbiddenException('Invalid registration role');
    }

    // Check duplicate email
    const existingUser = await this.userRepository.findOne({
      where: { email },
      withDeleted: true,
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Validate bcrypt password limit
    if (Buffer.byteLength(createUserDto.password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password exceeds 72 bytes',
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(
      createUserDto.password,
      12,
    );

    // Create user object
    const user = this.userRepository.create({
      fullName: createUserDto.fullName,
      email,
      passwordHash,
      phoneNumber: createUserDto.phoneNumber,
      role: createUserDto.role,
      city: createUserDto.city,
      address: createUserDto.address,
      status: UserStatus.PENDING,
    });

    // Save user
    try {
      const savedUser = await this.userRepository.save(user);

      return {
        message: 'Registration successful. Awaiting admin approval.',
        user: {
          id: savedUser.id,
          fullName: savedUser.fullName,
          email: savedUser.email,
          role: savedUser.role,
          status: savedUser.status,
          createdAt: savedUser.createdAt,
        },
      };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('Email already registered');
      }

      throw error;
    }
  }

  // Retrieve all users for admin
  async findAll() {
    return this.userRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // Retrieve user by ID
  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Retrieve user by email for authentication
  async findByEmail(email: string): Promise<User | null> {
  return this.userRepository
    .createQueryBuilder('user')
    .addSelect('user.passwordHash')
    .addSelect('user.sessionVersion')
    .where('user.email = :email', {
      email: email.trim().toLowerCase(),
    })
    .getOne();
}

  // Update personal information
  async updateProfile(
    id: string,
    updateUserDto: UpdateUserDto,
  ) {
    await this.findById(id);

    const changes: UpdateUserDto = {};

    if (updateUserDto.fullName !== undefined) {
      changes.fullName = updateUserDto.fullName;
    }

    if (updateUserDto.phoneNumber !== undefined) {
      changes.phoneNumber = updateUserDto.phoneNumber;
    }

    if (updateUserDto.city !== undefined) {
      changes.city = updateUserDto.city;
    }

    if (updateUserDto.address !== undefined) {
      changes.address = updateUserDto.address;
    }

    if (Object.keys(changes).length === 0) {
      throw new BadRequestException(
        'Provide at least one field to update',
      );
    }

    await this.userRepository.update(id, changes);

    return {
      message: 'Profile updated successfully',
      user: await this.findById(id),
    };
  }

  // Admin updates user account status
  async updateStatus(
  id: string,
  status: UserStatus,
  actorId: string,
) {
  return this.userRepository.manager.transaction(
    async (manager) => {
      const repository = manager.getRepository(User);

      const user = await repository.findOne({
        where: { id },

        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.role === UserRole.ADMIN) {
        throw new ForbiddenException(
          'Cannot modify administrator status',
        );
      }

      if (user.status === status) {
        throw new BadRequestException(
          'Account already has this status',
        );
      }

      const previousStatus = user.status;

      user.status = status;

      if (
        status === UserStatus.ACTIVE &&
        !user.verifiedAt
      ) {
        user.verifiedAt = new Date();
      }

      await repository.save(user);

      // Invalidate existing tokens
      await repository.increment(
        { id },
        'sessionVersion',
        1,
      );

      // Record admin activity
      await this.auditService.record(
        manager,
        actorId,
        'UPDATE',
        'users',
        id,

        'Account status changed from ' +
          previousStatus +
          ' to ' +
          status,
      );

      return {
        success: true,
        message: 'Account status updated successfully',
        id,
        status,
      };
    },
  );
}



  // Record successful login
  async updateLastLogin(id: string) {
    await this.userRepository.update(id, {
      lastLoginAt: new Date(),
    });
  }

  // Find user with a valid session
async findActiveSession(
  id: string,
  sessionVersion: number,
) {
  return this.userRepository.findOne({
    where: {
      id,
      sessionVersion,
      status: UserStatus.ACTIVE,
    },
  });
}

// Logout from all devices
async logout(userId: string) {
  return this.userRepository.manager.transaction(
    async (manager) => {
      const repository = manager.getRepository(User);

      await repository.increment(
        { id: userId },
        'sessionVersion',
        1,
      );

      await this.auditService.record(
        manager,
        userId,
        'LOGOUT',
        'users',
        userId,
        'User logged out of all sessions',
      );

      return {
        success: true,
        message: 'Logged out successfully',
      };
    },
  );
}
}

