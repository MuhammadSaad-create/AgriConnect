import type { ConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const port = Number(
    configService.getOrThrow<string>('DB_PORT'),
  );

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid database port');
  }

  return {
    type: 'postgres',

    host: configService.getOrThrow<string>('DB_HOST'),

    port,

    username: configService.getOrThrow<string>('DB_USERNAME'),

    password: configService.getOrThrow<string>('DB_PASSWORD'),

    database: configService.getOrThrow<string>('DB_NAME'),

    autoLoadEntities: true,

    synchronize: false,

    logging: false,

    retryAttempts: 3,

    retryDelay: 3000,
  };
};