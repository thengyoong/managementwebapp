import { IsString, IsNumber, IsDateString } from 'class-validator'

export class PostOrderEventDto {
  @IsString() brandId: string
  @IsString() outletId: string
  @IsString() orderId: string
  @IsString() orderNumber: string
  @IsNumber() subtotal: number
  @IsNumber() serviceCharge: number
  @IsNumber() taxAmount: number
  @IsNumber() total: number
  @IsString() paymentMethod: string
  @IsDateString() occurredAt: string
}
