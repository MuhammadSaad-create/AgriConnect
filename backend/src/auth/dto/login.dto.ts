import { ApiProperty } from '@nestjs/swagger';

import {
  IsEmail,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import {
  Transform,
  type TransformFnParams,
} from 'class-transformer';

export class LoginDto {
  @ApiProperty({
    example: 'saad@example.com',
    description: 'Registered email address',
  })
  @Transform(({ value }: TransformFnParams) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    description: 'Account password',
    format: 'password',
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password!: string;
}