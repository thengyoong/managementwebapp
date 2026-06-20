import { IsString, IsOptional, IsUUID, Length } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateRegionDto {
  @ApiProperty()
  @IsUUID()
  nationId: string

  @ApiProperty()
  @IsUUID()
  brandId: string

  @ApiProperty({ example: 'KL' })
  @IsString() @Length(1, 20)
  code: string

  @ApiProperty({ example: 'Kuala Lumpur' })
  @IsString() @Length(1, 100)
  name: string
}
