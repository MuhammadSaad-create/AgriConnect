import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class AppService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // Existing endpoint retained until controller update
  getHello(): string {
    return 'Hello World!';
  }

  // Application information
  getAppInfo() {
    return {
      success: true,
      application: 'AgriConnect',
      description:
        'Agricultural Marketplace and Supply Chain Management System',
      version: '1.0.0',
      status: 'Running',
      documentation: '/api/docs',
      healthCheck: '/api/health',
    };
  }

  // Application and database health check
  async getHealth() {
    try {
      await this.dataSource.query('SELECT 1');

      return {
        success: true,
        application: 'AgriConnect',
        status: 'Healthy',
        database: 'Connected',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        success: false,
        application: 'AgriConnect',
        status: 'Unhealthy',
        database: 'Unavailable',
        timestamp: new Date().toISOString(),
      });
    }
  }
}