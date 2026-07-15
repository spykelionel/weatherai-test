import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { RuleType } from '../../rules/rule.types';

const RULE_TYPES: RuleType[] = [
  'RAIN',
  'TEMP_ABOVE',
  'TEMP_BELOW',
  'WIND_ABOVE',
  'FROST',
];

export class LocationDto {
  @IsLatitude()
  lat!: number;

  @IsLongitude()
  lon!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}

export class RuleDto {
  @IsEnum(RULE_TYPES, { message: `type must be one of: ${RULE_TYPES.join(', ')}` })
  type!: RuleType;

  @IsOptional()
  @IsNumber()
  threshold?: number;
}

export class CreateSubscriptionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string;

  @ValidateNested()
  @Type(() => LocationDto)
  location!: LocationDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => RuleDto)
  rules!: RuleDto[];
}
