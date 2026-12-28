import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  Transform,
  Type,
  type TransformFnParams,
} from 'class-transformer';

import {
  IsDateString,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

import { OrderStatus } from '../entities/order.entity.js';

// ====================================
// CREATE ORDER VALIDATION
// ====================================

export class CreateOrderDto {
  @ApiProperty({
    format: 'uuid',
    description: 'ID from GET /api/crop-listings',
  })
  @IsUUID()
  cropListingId!: string;

  @ApiProperty({
    example: 200,
    minimum: 1,
    maximum: 1000000000,
  })
  @IsInt()
  @Min(1)
  @Max(1000000000)
  quantity!: number;

  @ApiProperty({
    format: 'date',
    description: 'Today or later, YYYY-MM-DD (Pakistan)',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  requestedDeliveryDate!: string;

  @ApiProperty({
    example: 'Shop 12, G-9 Markaz, Islamabad',
  })
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 300)
  deliveryAddress!: string;
}

// ====================================
// ACCEPT OR REJECT ORDER
// ====================================

export class DecisionDto {
  @ApiProperty({
    enum: ['ACCEPTED', 'REJECTED'],
  })
  @IsIn([
    OrderStatus.ACCEPTED,
    OrderStatus.REJECTED,
  ])
  decision!:
    | OrderStatus.ACCEPTED
    | OrderStatus.REJECTED;
}

// ====================================
// ADVANCE ORDER STATUS
// ====================================

export class AdvanceOrderDto {
  @ApiProperty({
    enum: ['PROCESSING', 'READY_FOR_PICKUP'],
  })
  @IsIn([
    OrderStatus.PROCESSING,
    OrderStatus.READY_FOR_PICKUP,
  ])
  status!:
    | OrderStatus.PROCESSING
    | OrderStatus.READY_FOR_PICKUP;
}

// ====================================
// ORDER PAGINATION
// ====================================

export class OrderPageDto {
  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;

  @ApiPropertyOptional({ default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;
}