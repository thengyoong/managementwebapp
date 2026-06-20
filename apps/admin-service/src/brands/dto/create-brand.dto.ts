import { IsString, IsOptional, IsUUID, IsEnum, Length } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { BrandType } from '@prisma/client'

export class CreateBrandDto {
  @ApiProperty()
  @IsUUID()
  nationId: string

  @ApiProperty({ example: 'BRAND_A' })
  @IsString() @Length(1, 50)
  code: string

  @ApiProperty({ example: 'Brand A Restaurant' })
  @IsString() @Length(1, 100)
  name: string

  @ApiProperty({ enum: BrandType, example: 'restaurant' })
  @IsEnum(BrandType)
  type: BrandType

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  logoUrl?: string

  @ApiPropertyOptional()
  @IsOptional() @IsString() @Length(0, 500)
  description?: string
}
