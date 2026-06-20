import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsDateString, IsUUID, IsEnum, MaxLength, IsArray, ValidateNested, IsNumber, IsBoolean, IsInt, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class CreateModifierOptionDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string
  @ApiPropertyOptional() @IsOptional() @IsNumber() priceAdjustment?: number
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
}

export class CreateModifierGroupDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string
  @ApiPropertyOptional() @IsOptional() @IsBoolean() required?: boolean
  @ApiPropertyOptional() @IsOptional() @IsBoolean() multiSelect?: boolean
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) minSelect?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) maxSelect?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
  @ApiPropertyOptional({ type: [CreateModifierOptionDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateModifierOptionDto)
  options?: CreateModifierOptionDto[]
}

export class CreateMenuItemDto {
  @ApiProperty() @IsString() @MaxLength(150) name: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(50) sku?: string
  @ApiProperty() @IsNumber() basePrice: number
  @ApiPropertyOptional() @IsOptional() @IsBoolean() taxable?: boolean
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) preparationMin?: number
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
  @ApiPropertyOptional({ type: [CreateModifierGroupDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateModifierGroupDto)
  modifierGroups?: CreateModifierGroupDto[]
}

export class CreateMenuCategoryDto {
  @ApiProperty() @IsString() @MaxLength(100) name: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
  @ApiPropertyOptional({ type: [CreateMenuItemDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateMenuItemDto)
  items?: CreateMenuItemDto[]
}

export class CreateMenuDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() outletId?: string
  @ApiProperty() @IsString() @MaxLength(100) name: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsDateString() validFrom?: string
  @ApiPropertyOptional() @IsOptional() @IsDateString() validTo?: string
  @ApiPropertyOptional({ type: [CreateMenuCategoryDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateMenuCategoryDto)
  categories?: CreateMenuCategoryDto[]
}
