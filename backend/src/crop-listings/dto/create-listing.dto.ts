import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  CropUnit,
  QualityGrade,
} from '../entities/crop-listing.entity.js';

import { VerificationStatus } from
  '../entities/farmer-profile.entity.js';

export class CreateFarmerProfileDto {
  @ApiProperty({
    example: 'Saad Agricultural Farm',
  })
  @IsString()
  @Length(3, 150)
  @Matches(/\S/)
  farmName!: string;

  @ApiProperty({
    example: 'Islamabad, Pakistan',
  })
  @IsString()
  @Length(3, 200)
  @Matches(/\S/)
  location!: string;

  @ApiProperty({
    example: '03001234567',
  })
  @IsString()
  @Matches(/^\+?[0-9]{10,15}$/)
  contact!: string;
}

export class VerifyFarmerDto {
  @ApiProperty({
    enum: [
      VerificationStatus.APPROVED,
      VerificationStatus.REJECTED,
    ],
    example: VerificationStatus.APPROVED,
  })
  @IsIn([
    VerificationStatus.APPROVED,
    VerificationStatus.REJECTED,
  ])
  verificationStatus!: VerificationStatus;
}

export class CreateCropListingDto {
  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({
    example: 'Premium Wheat',
  })
  @IsString()
  @Length(3, 150)
  @Matches(/\S/)
  title!: string;

  @ApiProperty({
    example: 'Freshly harvested high-quality wheat.',
  })
  @IsString()
  @Length(10, 2000)
  @Matches(/\S/)
  description!: string;

  @ApiProperty({
    example: 1000,
  })
  @IsInt()
  @Min(1)
  @Max(1000000000)
  quantityListed!: number;

  @ApiProperty({
    enum: CropUnit,
    example: CropUnit.KG,
  })
  @IsEnum(CropUnit)
  unit!: CropUnit;

  @ApiProperty({
    example: 95.5,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  pricePerUnit!: number;

  @ApiProperty({
    enum: QualityGrade,
    example: QualityGrade.A,
  })
  @IsEnum(QualityGrade)
  qualityGrade!: QualityGrade;

  @ApiProperty({
    example: 'Islamabad',
  })
  @IsString()
  @Length(3, 200)
  @Matches(/\S/)
  location!: string;

  @ApiPropertyOptional({
    example: '2026-12-20',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  harvestDate?: string;

  @ApiProperty({
    example: '2026-12-25',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  availableFrom!: string;

  @ApiProperty({
    example: '2027-02-28',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  availableUntil!: string;
}