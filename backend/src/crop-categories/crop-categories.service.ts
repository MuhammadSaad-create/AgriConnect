import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  QueryFailedError,
} from 'typeorm';

import type { EntityManager } from 'typeorm';

import {
  CropCategory,
} from './entities/crop-category.entity.js';

import {
  CreateCropCategoryDto,
} from './dto/create-crop-category.dto.js';

import {
  UpdateCropCategoryDto,
} from './dto/update-crop-category.dto.js';

import {
  AuditService,
} from '../audit-logs/audit.service.js';

@Injectable()
export class CropCategoriesService {
  constructor(
    @InjectRepository(CropCategory)
    private readonly categoryRepository:
      Repository<CropCategory>,

    private readonly auditService: AuditService,
  ) {}

  // Execute category changes inside transactions
  private async executeTransaction<T>(
    operation: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.categoryRepository.manager
        .transaction(operation);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const dbError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          dbError.code === '23505' &&
          dbError.constraint === 'UQ_crop_category_name'
        ) {
          throw new ConflictException(
            'Crop category already exists',
          );
        }
      }

      throw error;
    }
  }

  // 1. Create category
  async create(
    dto: CreateCropCategoryDto,
    actorId: string,
  ) {
    return this.executeTransaction(async (manager) => {
      const repository =
        manager.getRepository(CropCategory);

      const category = repository.create({
        name: dto.name,
        description: dto.description ?? null,
        active: true,
      });

      const savedCategory =
        await repository.save(category);

      await this.auditService.record(
        manager,
        actorId,
        'CREATE',
        'crop_categories',
        savedCategory.id,
        'Created category: ' + savedCategory.name,
      );

      return {
        success: true,
        message: 'Crop category created successfully',
        category: savedCategory,
      };
    });
  }

  // 2. Retrieve categories
  async findAll(isAdmin: boolean) {
    return this.categoryRepository.find({
      where: isAdmin ? {} : { active: true },

      order: {
        name: 'ASC',
      },
    });
  }

  // 3. Retrieve a specific category
  async findOne(
    id: string,
    isAdmin: boolean,
  ) {
    const category =
      await this.categoryRepository.findOne({
        where: isAdmin
          ? { id }
          : { id, active: true },
      });

    if (!category) {
      throw new NotFoundException(
        'Crop category not found',
      );
    }

    return category;
  }

  // 4. Update category
  async update(
    id: string,
    dto: UpdateCropCategoryDto,
    actorId: string,
  ) {
    return this.executeTransaction(async (manager) => {
      const repository =
        manager.getRepository(CropCategory);

      const category = await repository.findOne({
        where: { id },

        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!category) {
        throw new NotFoundException(
          'Crop category not found',
        );
      }

      const changes: string[] = [];

      if (
        dto.name !== undefined &&
        dto.name !== category.name
      ) {
        category.name = dto.name;
        changes.push('name');
      }

      if (
        dto.description !== undefined &&
        dto.description !== category.description
      ) {
        category.description = dto.description;
        changes.push('description');
      }

      if (
        dto.active !== undefined &&
        dto.active !== category.active
      ) {
        category.active = dto.active;
        changes.push('active');
      }

      if (changes.length === 0) {
        throw new BadRequestException(
          'Provide at least one changed field',
        );
      }

      const updatedCategory =
        await repository.save(category);

      await this.auditService.record(
        manager,
        actorId,
        'UPDATE',
        'crop_categories',
        category.id,

        'Updated category ' +
          category.name +
          '. Fields: ' +
          changes.join(', '),
      );

      return {
        success: true,
        message: 'Crop category updated successfully',
        category: updatedCategory,
      };
    });
  }

  // 5. Deactivate category
  async remove(
    id: string,
    actorId: string,
  ) {
    return this.executeTransaction(async (manager) => {
      const repository =
        manager.getRepository(CropCategory);

      const category = await repository.findOne({
        where: { id },

        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!category) {
        throw new NotFoundException(
          'Crop category not found',
        );
      }

      if (!category.active) {
        throw new BadRequestException(
          'Category is already inactive',
        );
      }

      category.active = false;

      await repository.save(category);

      await this.auditService.record(
        manager,
        actorId,
        'DELETE',
        'crop_categories',
        category.id,
        'Deactivated category: ' + category.name,
      );

      return {
        success: true,
        message: 'Crop category deactivated successfully',
        id: category.id,
      };
    });
  }
}