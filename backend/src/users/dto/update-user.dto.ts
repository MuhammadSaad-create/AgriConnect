import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsString, Length, ValidateIf } from 'class-validator';
import { CreateUserDto } from './create-user.dto.js';

// Keep login credentials, role and verification out of profile updates.
export class UpdateUserDto extends PickType(CreateUserDto, [
  'phoneNumber', 'city', 'address',
] as const) {
  @ApiPropertyOptional({ minLength: 2, maxLength: 100 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 100)
  fullName?: string;
}
