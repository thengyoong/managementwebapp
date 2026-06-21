import { IsString, IsOptional, IsNumber, IsArray, IsObject } from 'class-validator'
import { Type } from 'class-transformer'

export class CreatePromotionDto {
  @IsString() brandId: string
  @IsOptional() @IsString() outletId?: string
  @IsString() name: string
  @IsOptional() @IsString() description?: string
  @IsString() type: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsObject() conditions?: Record<string, any>
  @IsString() discountType: string
  @IsNumber() @Type(() => Number) discountValue: number
  @IsOptional() @IsArray() @IsString({ each: true }) menuItemIds?: string[]
  @IsString() validFrom: string
  @IsOptional() @IsString() validUntil?: string
}

export class UpdatePromotionDto {
  @IsOptional() @IsString() name?: string
  @IsOptional() @IsString() description?: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsObject() conditions?: Record<string, any>
  @IsOptional() @IsString() discountType?: string
  @IsOptional() @IsNumber() @Type(() => Number) discountValue?: number
  @IsOptional() @IsArray() @IsString({ each: true }) menuItemIds?: string[]
  @IsOptional() @IsString() validFrom?: string
  @IsOptional() @IsString() validUntil?: string
}

export class UpsertSalesTargetDto {
  @IsString() brandId: string
  @IsOptional() @IsString() outletId?: string
  @IsString() period: string
  @IsNumber() @Type(() => Number) targetRevenue: number
  @IsOptional() @IsString() notes?: string
}
