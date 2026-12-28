import {
  Length,
  Matches,
} from 'class-validator';

export class OpenDisputeDto {
  @Length(5, 500)
  @Matches(/\S/)
  reason!: string;
}

export class ResolveDisputeDto {
  @Length(5, 500)
  @Matches(/\S/)
  resolution!: string;
}