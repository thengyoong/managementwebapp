import { IsString, IsEnum, IsOptional, IsInt, IsBoolean, IsIP, Min, MaxLength } from 'class-validator'

export enum PrinterTypeDto {
  receipt = 'receipt',
  kitchen = 'kitchen',
  bar = 'bar',
  custom = 'custom',
}

export class CreatePrinterDto {
  @IsString() outletId: string
  @IsString() @MaxLength(100) name: string
  @IsString() ipAddress: string
  @IsOptional() @IsInt() @Min(1) port?: number
  @IsOptional() @IsEnum(PrinterTypeDto) type?: PrinterTypeDto
}

export class UpdatePrinterDto {
  @IsOptional() @IsString() @MaxLength(100) name?: string
  @IsOptional() @IsString() ipAddress?: string
  @IsOptional() @IsInt() @Min(1) port?: number
  @IsOptional() @IsEnum(PrinterTypeDto) type?: PrinterTypeDto
  @IsOptional() @IsBoolean() isActive?: boolean
}
