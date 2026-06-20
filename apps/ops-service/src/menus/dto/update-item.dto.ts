import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsNumber, IsBoolean, IsInt, Min, MaxLength, IsEnum } from 'class-validator'

export enum ItemStatusDto {
  available = 'available',
  unavailable = 'unavailable',
  out_of_stock = 'out_of_stock',
}

export class UpdateMenuItemDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(150) name?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsNumber() basePrice?: number
  @ApiPropertyOptional() @IsOptional() @IsBoolean() taxable?: boolean
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) preparationMin?: number
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string
  @ApiPropertyOptional({ enum: ItemStatusDto }) @IsOptional() @IsEnum(ItemStatusDto) status?: ItemStatusDto
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
}

export class SetItemAvailabilityDto {
  @ApiPropertyOptional({ enum: ItemStatusDto }) @IsEnum(ItemStatusDto) status: ItemStatusDto
}

export class SetOutletPriceDto {
  @ApiPropertyOptional() @IsNumber() price: number
}
