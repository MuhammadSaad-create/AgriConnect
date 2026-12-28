import {
  IsInt,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

// Driver profile validation
export class DriverDto {
  @Length(2, 60)
  vehicle!: string;

  @Matches(/^[A-Z0-9-]{3,30}$/)
  registration!: string;

  @IsInt()
  @Min(1)
  @Max(100000)
  capacityKg!: number;
}

// Transportation booking validation
export class BookingDto {
  @Length(5, 240)
  pickup!: string;

  @Length(2, 80)
  region!: string;

  @IsInt()
  @Min(1)
  @Max(100000)
  weightKg!: number;
}