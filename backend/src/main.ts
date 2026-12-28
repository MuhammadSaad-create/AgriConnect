import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const logger = new Logger('AgriConnect');

  // Initialize NestJS application
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // Environment configuration
  const configService = app.get(ConfigService);

  const port = Number(
    configService.get<string>('PORT') ?? '3000',
  );

  const frontendUrl =
    configService.getOrThrow<string>('FRONTEND_URL');

  // Verify PostgreSQL connection
  const dataSource = app.get(DataSource);

  try {
    await dataSource.query('SELECT 1');

    logger.log('PostgreSQL database connected successfully');
  } catch (error) {
    logger.error('Database connection verification failed');
    await app.close();
    throw error;
  }

  // Global API prefix
  app.setGlobalPrefix('api');

  // Frontend communication
  app.enableCors({
    origin: frontendUrl,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global input validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('AgriConnect API')
    .setDescription(
      'Agricultural Marketplace and Supply Chain Management System',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup('api/docs', app, document);

  // Start server
  await app.listen(port);

  logger.log('AgriConnect backend started successfully');
  logger.log(`Server: http://localhost:${port}/api`);
  logger.log(`Swagger: http://localhost:${port}/api/docs`);
}

await bootstrap();