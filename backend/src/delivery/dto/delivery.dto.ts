import {
  Length,
  Matches,
} from 'class-validator';

// Delivery evidence validation
export class EvidenceDto {
  @Length(3, 180)
  @Matches(/\S/)
  evidence!: string;
}