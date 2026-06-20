import { IsString, IsOptional, IsUUID, IsEnum, IsBoolean, Length } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { StationType } from '@prisma/client'

export class CreateStationDto {
  @ApiProperty()
  @IsUUID()
  outletId: string

  @ApiProperty({ example: 'POS-01' })
  @IsString() @Length(1, 20)
  code: string

  @ApiProperty({ example: 'Main Cashier' })
  @IsString() @Length(1, 50)
  name: string

  @ApiProperty({ enum: StationType })
  @IsEnum(StationType)
  type: StationType

  @ApiPropertyOptional({ example: 'DEVICE-MAC-001' })
  @IsOptional() @IsString() @Length(0, 100)
  deviceId?: string

  @ApiPropertyOptional({ example: '192.168.1.100' })
  @IsOptional() @IsString() @Length(0, 45)
  ipAddress?: string

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  isActive?: boolean
}
