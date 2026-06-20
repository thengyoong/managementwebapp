import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsUUID, IsInt, Min, IsEnum, IsDateString, MaxLength, IsEmail } from 'class-validator'

export class CreateReservationDto {
  @ApiProperty() @IsUUID() outletId: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() tableId?: string
  @ApiProperty() @IsString() @MaxLength(100) guestName: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) guestPhone?: string
  @ApiPropertyOptional() @IsOptional() @IsEmail() @MaxLength(100) guestEmail?: string
  @ApiProperty() @IsInt() @Min(1) partySize: number
  @ApiProperty() @IsDateString() reservedFor: string
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) notes?: string
}

export enum ReservationStatusDto {
  confirmed = 'confirmed',
  seated = 'seated',
  completed = 'completed',
  no_show = 'no_show',
  cancelled = 'cancelled',
}

export class UpdateReservationStatusDto {
  @ApiProperty({ enum: ReservationStatusDto }) @IsEnum(ReservationStatusDto) status: ReservationStatusDto
  @ApiPropertyOptional() @IsOptional() @IsUUID() tableId?: string
}
