import {
  PartialType,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  IsBoolean,
  ValidateIf,
} from 'class-validator';

import {
  CreateCropCategoryDto,
} from './create-crop-category.dto.js';

export class UpdateCropCategoryDto extends PartialType(
  CreateCropCategoryDto,
  {
    skipNullProperties: false,
  },
) {
  @ApiPropertyOptional({
    example: true,
    description: 'Category availability status',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  active?: boolean;
}