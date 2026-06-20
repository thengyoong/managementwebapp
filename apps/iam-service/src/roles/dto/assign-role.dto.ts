import { IsUUID, IsString, IsEnum, IsOptional, IsDateString } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class AssignRoleDto {
  @ApiProperty()
  @IsUUID()
  userId: string

  @ApiProperty()
  @IsUUID()
  roleId: string

  @ApiProperty({ description: 'ID of the nation/brand/region/outlet this role applies to' })
  @IsUUID()
  scopeId: string

  @ApiProperty({ enum: ['global', 'nation', 'brand', 'region', 'outlet'] })
  @IsEnum(['global', 'nation', 'brand', 'region', 'outlet'])
  scopeType: string

  @ApiPropertyOptional({ description: 'ISO date when this assignment expires' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string
}
