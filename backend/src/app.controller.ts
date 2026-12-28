import { Controller, Get } from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';

import { AppService } from './app.service.js';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Application Information API
  @Get()
  @ApiOperation({
    summary: 'Get AgriConnect application information',
  })
  @ApiOkResponse({
    description: 'Application information retrieved successfully',
  })
  getAppInfo() {
    return this.appService.getAppInfo();
  }

  // Application Health Check API
  @Get('health')
  @ApiOperation({
    summary: 'Check backend and database health',
  })
  @ApiOkResponse({
    description: 'Backend and database are working successfully',
  })
  @ApiServiceUnavailableResponse({
    description: 'Database is currently unavailable',
  })
  getHealth() {
    return this.appService.getHealth();
  }
}