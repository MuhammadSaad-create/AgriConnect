import { ApiProperty } from '@nestjs/swagger';

import {
  Transform,
  type TransformFnParams,
} from 'class-transformer';

import {
  IsIn,
  IsString,
  Length,
  Matches,
} from 'class-validator';

const types = [
  'INDIVIDUAL',
  'RETAILER',
  'WHOLESALER',
  'RESTAURANT',
  'OTHER',
];

function trim({ value }: TransformFnParams) {
  return typeof value === 'string'
    ? value.trim()
    : value;
}

export class CreateBuyerProfileDto {
  @ApiProperty({
    example: 'Capital Fresh Mart',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  organizationName!: string;

  @ApiProperty({
    enum: types,
    example: 'RETAILER',
  })
  @IsIn(types)
  buyerType!: string;

  @ApiProperty({
    example: 'Islamabad',
  })
  @Transform(trim)
  @IsString()
  @Length(2, 200)
  location!: string;

  @ApiProperty({
    example: '03001234567',
  })
  @IsString()
  @Matches(/^\+?[0-9]{10,15}$/)
  contact!: string;
}