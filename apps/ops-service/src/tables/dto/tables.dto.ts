import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsUUID, IsInt, Min, MaxLength, IsEnum, IsBoolean, IsIn } from 'class-validator'

export class CreateFloorSectionDto {
  @ApiProperty() @IsUUID() outletId: string
  @ApiProperty() @IsString() @MaxLength(100) name: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
}

export class CreateTableDto {
  @ApiProperty() @IsUUID() floorSectionId: string
  @ApiProperty() @IsUUID() outletId: string
  @ApiProperty() @IsString() @MaxLength(20) tableNumber: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) capacity?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() posX?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() posY?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(40) width?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(40) height?: number
  @ApiPropertyOptional() @IsOptional() @IsIn(['square', 'round']) shape?: string
}

export enum TableStatusDto {
  available = 'available',
  occupied = 'occupied',
  reserved = 'reserved',
  dirty = 'dirty',
  inactive = 'inactive',
}

export class UpdateTableStatusDto {
  @ApiProperty({ enum: TableStatusDto }) @IsEnum(TableStatusDto) status: TableStatusDto
}

export class UpdateTableDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) tableNumber?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) capacity?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() posX?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() posY?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(40) width?: number
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(40) height?: number
  @ApiPropertyOptional() @IsOptional() @IsIn(['square', 'round']) shape?: string
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean
}

export class UpdateFloorSectionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) name?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sortOrder?: number
}
