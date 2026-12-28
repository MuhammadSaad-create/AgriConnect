import { Module } from '@nestjs/common';

import {
  JwtModule,
  type JwtModuleOptions,
} from '@nestjs/jwt';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { UsersModule } from '../users/users.module.js';

import { AuthService } from './auth.service.js';

import { AuthController } from './auth.controller.js';

@Module({
  imports: [
    UsersModule,

    ConfigModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (
        configService: ConfigService,
      ): JwtModuleOptions => {
        const secret =
          configService.getOrThrow<string>('JWT_SECRET');

        const expiry =
          configService.get<string>('JWT_EXPIRES_IN') ?? '1d';

        const durations: Record<string, number> = {
          '15m': 900,
          '1h': 3600,
          '12h': 43200,
          '1d': 86400,
          '7d': 604800,
        };

        if (!Object.hasOwn(durations, expiry)) {
          throw new Error('Invalid JWT expiration value');
        }

        if (secret.length < 32) {
          throw new Error('JWT_SECRET is too short');
        }

        return {
          secret,

          signOptions: {
            algorithm: 'HS256',
            expiresIn: durations[expiry],
          },
        };
      },
    }),
  ],

  controllers: [AuthController],

  providers: [AuthService],

  exports: [AuthService, JwtModule],
})
export class AuthModule {}