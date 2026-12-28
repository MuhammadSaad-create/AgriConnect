import {
  PartialType,
  PickType,
} from '@nestjs/swagger';

import { CreateCropListingDto } from
  './create-listing.dto.js';

export class UpdateListingDto extends PartialType(
  PickType(CreateCropListingDto, [
    'title',
    'description',
    'quantityListed',
    'pricePerUnit',
    'qualityGrade',
    'location',
    'harvestDate',
    'availableFrom',
    'availableUntil',
  ] as const),
  {
    skipNullProperties: false,
  },
) {}