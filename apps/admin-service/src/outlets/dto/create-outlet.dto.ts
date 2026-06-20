import { IsString, IsOptional, IsUUID, IsEnum, IsInt, Min, Max, Length } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { OutletType, OutletStatus } from '@prisma/client'

export class CreateOutletDto {
  @ApiProperty()
  @IsUUID()
  brandId: string

  @ApiProperty()
  @IsUUID()
  regionId: string

  @ApiProperty({ example: 'KL-001' })
  @IsString() @Length(1, 20)
  code: string

  @ApiProperty({ example: 'KLCC Outlet' })
  @IsString() @Length(1, 100)
  name: string

  @ApiProperty({ enum: OutletType, default: 'company_owned' })
  @IsEnum(OutletType)
  outletType: OutletType

  @ApiPropertyOptional({ enum: OutletStatus, default: 'active' })
  @IsOptional() @IsEnum(OutletStatus)
  status?: OutletStatus

  @ApiPropertyOptional({ example: 'Lot 123, KLCC, Kuala Lumpur 50088' })
  @IsOptional() @IsString() @Length(0, 500)
  address?: string

  @ApiPropertyOptional({ example: '+60312345678' })
  @IsOptional() @IsString() @Length(0, 30)
  phone?: string

  @ApiPropertyOptional({ example: 'klcc@brandA.com' })
  @IsOptional() @IsString() @Length(0, 100)
  email?: string

  @ApiPropertyOptional({ example: 80 })
  @IsOptional() @IsInt() @Min(0) @Max(9999)
  seatingCapacity?: number

  @ApiPropertyOptional({ description: 'Franchisee company name (required when outletType=franchised)' })
  @IsOptional() @IsString() @Length(0, 200)
  franchiseeName?: string

  @ApiPropertyOptional({ example: '2024-01-01', description: 'ISO 8601 date' })
  @IsOptional() @IsString()
  franchiseStartDate?: string

  @ApiPropertyOptional({ example: '2027-12-31', description: 'ISO 8601 date' })
  @IsOptional() @IsString()
  franchiseEndDate?: string
}
