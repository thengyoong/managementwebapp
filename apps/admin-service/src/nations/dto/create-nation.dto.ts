import { IsString, IsOptional, Length } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateNationDto {
  @ApiProperty({ example: 'MY' })
  @IsString() @Length(2, 5)
  code: string

  @ApiProperty({ example: 'Malaysia' })
  @IsString() @Length(1, 100)
  name: string

  @ApiPropertyOptional({ example: 'MYR', description: 'ISO 4217 currency code, defaults to MYR' })
  @IsOptional() @IsString() @Length(3, 3)
  currencyCode?: string

  @ApiPropertyOptional({ example: 'Asia/Kuala_Lumpur' })
  @IsOptional() @IsString() @Length(1, 50)
  timezone?: string

  @ApiPropertyOptional({ example: '+60' })
  @IsOptional() @IsString() @Length(1, 10)
  phonePrefix?: string

  @ApiPropertyOptional({ example: 'en-MY' })
  @IsOptional() @IsString() @Length(1, 10)
  locale?: string

  @ApiPropertyOptional({ example: 'SST', description: 'Tax regime (SST, GST, VAT, etc.)' })
  @IsOptional() @IsString() @Length(1, 50)
  taxRegime?: string
}
