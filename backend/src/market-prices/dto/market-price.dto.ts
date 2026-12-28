import {
  IsString,
  IsUUID,
  IsDateString,
  Length,
  Matches,
  IsOptional,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  Transform,
  type TransformFnParams,
} from 'class-transformer';

// Remove unnecessary spaces
function trim({ value }: TransformFnParams) {
  return typeof value === 'string'
    ? value.trim()
    : value;
}

// Create market price validation
export class CreateMarketPriceDto {
  @ApiProperty({
    description: 'Crop category ID',
    format: 'uuid',
  })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({
    example: 'Wheat',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  cropName!: string;

  @ApiProperty({
    example: 'Sabzi Mandi',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  marketName!: string;

  @ApiProperty({
    example: 'Islamabad',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  city!: string;

  @ApiProperty({
    example: 'KG',
  })
  @Transform(trim)
  @IsString()
  @Length(1, 20)
  unit!: string;

  @ApiProperty({
    example: 'A',
  })
  @Transform(trim)
  @IsString()
  @Length(1, 10)
  qualityGrade!: string;

  @ApiProperty({
    example: '105.50',
    description: 'Positive price per unit in PKR',
  })
  @IsString()
  @Matches(
    /^(?!0+(?:\.0+)?$)\d{1,10}(?:\.\d{1,2})?$/,
    {
      message:
        'Price must be positive with up to two decimal places',
    },
  )
  price!: string;

  @ApiProperty({
    example: '2026-12-26',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  priceDate!: string;

  @ApiProperty({
    example: 'Agricultural Market Price Bulletin',
  })
  @Transform(trim)
  @IsString()
  @Length(3, 255)
  source!: string;
}

// Search and filter market prices
export class MarketPriceQueryDto {
  @ApiPropertyOptional({
    example: 'Wheat',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  cropName?: string;

  @ApiPropertyOptional({
    example: 'Islamabad',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  city?: string;

  @ApiPropertyOptional({
    example: 'KG',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 20)
  unit?: string;

  @ApiPropertyOptional({
    example: 'A',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 10)
  qualityGrade?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-26',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  toDate?: string;
}