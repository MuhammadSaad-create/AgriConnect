import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEmail, IsIn, IsOptional, IsString, Length, Matches, MaxLength,
} from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum.js';

const publicRoles = [UserRole.FARMER, UserRole.BUYER, UserRole.TRANSPORTER];

function trim({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateUserDto {
  @ApiProperty({ example: 'Ali Khan', minLength: 2, maxLength: 100 })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  fullName!: string;

  @ApiProperty({ example: 'ali@example.com', maxLength: 255 })
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ format: 'password', writeOnly: true, minLength: 8 })
  @IsString()
  @Length(8, 72)
  @Matches(/\S/, { message: 'Password cannot contain only spaces' })
  password!: string;

  @ApiProperty({ enum: publicRoles, example: UserRole.FARMER })
  @IsIn(publicRoles)
  role!: UserRole.FARMER | UserRole.BUYER | UserRole.TRANSPORTER;

  @ApiPropertyOptional({ example: '03001234567', nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/, {
    message: 'Use 7 to 15 digits, optionally starting with +',
  })
  phoneNumber?: string | null;

  @ApiPropertyOptional({ example: 'Islamabad', nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  city?: string | null;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 500)
  address?: string | null;
}
