import { IsString, IsEnum, IsOptional, IsUUID, IsArray } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateRoleDto {
  @ApiProperty({ example: 'Finance Manager' })
  @IsString()
  name: string

  @ApiProperty({ enum: ['global', 'nation', 'brand', 'region', 'outlet'] })
  @IsEnum(['global', 'nation', 'brand', 'region', 'outlet'])
  scopeLevel: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  nationId?: string

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  permissionIds?: string[]
}
