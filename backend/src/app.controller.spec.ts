import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  // Mock database connection
  const mockDataSource = {
    query: vi.fn(),
  };

  // Initialize testing environment
  beforeEach(async () => {
    mockDataSource.query.mockReset();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [AppController],

        providers: [
          AppService,
          {
            provide: getDataSourceToken(),
            useValue: mockDataSource,
          },
        ],
      }).compile();

    appController = module.get<AppController>(
      AppController,
    );
  });

  // Test 01: Controller initialization
  it('should create the controller', () => {
    expect(appController).toBeDefined();
  });

  // Test 02: Application information
  it('should return AgriConnect application information', () => {
    const result = appController.getAppInfo();

    expect(result.success).toBe(true);
    expect(result.application).toBe('AgriConnect');
    expect(result.version).toBe('1.0.0');
    expect(result.status).toBe('Running');
    expect(result.documentation).toBe('/api/docs');
    expect(result.healthCheck).toBe('/api/health');
  });

  // Test 03: Healthy database connection
  it('should return healthy status when database responds', async () => {
    mockDataSource.query.mockResolvedValueOnce([
      { result: 1 },
    ]);

    const result = await appController.getHealth();

    expect(result.success).toBe(true);
    expect(result.status).toBe('Healthy');
    expect(result.database).toBe('Connected');
    expect(result.application).toBe('AgriConnect');

    expect(mockDataSource.query).toHaveBeenCalledWith(
      'SELECT 1',
    );
  });

  // Test 04: Database connection failure
  it('should return 503 when database is unavailable', async () => {
    mockDataSource.query.mockRejectedValueOnce(
      new Error('Database connection failed'),
    );

    await expect(
      appController.getHealth(),
    ).rejects.toMatchObject({
      status: 503,
      response: {
        success: false,
        status: 'Unhealthy',
        database: 'Unavailable',
      },
    });
  });
});