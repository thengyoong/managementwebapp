import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsString, IsOptional, IsUUID, IsNumber, Min } from 'class-validator'

export class OpenShiftDto {
  @ApiProperty() @IsUUID() outletId: string
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) openingFloat?: number
}

export class CloseShiftDto {
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) closingCash?: number
}
