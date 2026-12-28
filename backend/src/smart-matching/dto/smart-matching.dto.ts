import {
  IsString,
  IsOptional,
  IsNumber,
  IsInt,
  Length,
  Min,
  Max,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  Transform,
  Type,
  type TransformFnParams,
} from 'class-transformer';

// Remove unnecessary spaces
function trim({ value }: TransformFnParams) {
  return typeof value === 'string'
    ? value.trim()
    : value;
}

// Buyer requirements for smart matching
export class SmartMatchingDto {

  // Required crop name
  @ApiProperty({
    example: 'Wheat',
    description: 'Required crop name',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  cropName!: string;

  // Required quantity
  @ApiProperty({
    example: 500,
    description: 'Required crop quantity',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000)
  quantity!: number;

  // Measurement unit
  @ApiProperty({
    example: 'KG',
    description: 'Required measurement unit',
  })
  @Transform(trim)
  @IsString()
  @Length(1, 20)
  unit!: string;

  // Maximum acceptable price
  @ApiPropertyOptional({
    example: 110,
    description: 'Maximum price per unit in PKR',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({
    maxDecimalPlaces: 2,
  })
  @Min(0.01)
  @Max(9999999999.99)
  maxPrice?: number;

  // Preferred location
  @ApiPropertyOptional({
    example: 'Islamabad',
    description: 'Preferred crop location',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  location?: string;

  // Preferred quality grade
  @ApiPropertyOptional({
    example: 'A',
    description: 'Preferred crop quality grade',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 10)
  qualityGrade?: string;

  // Recommendation limit
  @ApiPropertyOptional({
    example: 10,
    description: 'Maximum recommendations to return',
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;
}