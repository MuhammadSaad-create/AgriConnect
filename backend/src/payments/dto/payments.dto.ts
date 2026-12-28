import { IsIn, Matches } from 'class-validator';

export class RecordPaymentDto {
  @Matches(/^[A-Z0-9-]{4,64}$/) reference!: string;
  @IsIn(['CASH', 'BANK_RECORD']) method!: string;
}
