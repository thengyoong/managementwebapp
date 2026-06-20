import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsUUID, IsInt, Min, IsEnum, IsArray, ValidateNested, IsNumber, MaxLength } from 'class-validator'
import { Type } from 'class-transformer'

export class CreateOrderDto {
  @ApiProperty() @IsUUID() outletId: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() tableId?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() shiftId?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) guestCount?: number
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) notes?: string
}

export class AddModifierDto {
  @ApiProperty() @IsUUID() modifierOptionId: string
}

export class AddOrderItemDto {
  @ApiProperty() @IsUUID() menuItemId: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) quantity?: number
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) notes?: string
  @ApiPropertyOptional({ type: [AddModifierDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => AddModifierDto)
  modifiers?: AddModifierDto[]
}

export class UpdateOrderItemDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) quantity?: number
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) notes?: string
}

export class VoidOrderItemDto {
  @ApiProperty() @IsString() @MaxLength(300) reason: string
}

export enum OrderStatusDto {
  in_prep = 'in_prep',
  served = 'served',
  closed = 'closed',
  voided = 'voided',
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatusDto }) @IsEnum(OrderStatusDto) status: OrderStatusDto
}

export class ProcessPaymentDto {
  @ApiProperty() @IsEnum(['cash', 'card', 'ewallet', 'loyalty_points', 'voucher']) method: string
  @ApiProperty() @IsNumber() amount: number
  @ApiPropertyOptional() @IsOptional() @IsNumber() tenderedAmount?: number
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) reference?: string
}
