import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  IsString,
  Length,
  IsOptional,
  MaxLength,
} from 'class-validator';

import {
  Transform,
  type TransformFnParams,
} from 'class-transformer';

export class CreateCropCategoryDto {
  @ApiProperty({
    example: 'Cereals',
    description: 'Name of the crop category',
  })
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string'
      ? value.trim().replace(/\s+/g, ' ')
      : value,
  )
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiPropertyOptional({
    example: 'Includes wheat, rice and maize',
  })
  @IsOptional()
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString()
  @MaxLength(500)
  description?: string | null;
}