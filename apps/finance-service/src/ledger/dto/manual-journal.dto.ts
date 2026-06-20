import { IsString, IsArray, IsNumber, IsOptional, IsDateString, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export class JournalLineDto {
  @IsString() accountId: string
  @IsOptional() @IsNumber() debit?: number
  @IsOptional() @IsNumber() credit?: number
  @IsOptional() @IsString() outletId?: string
  @IsOptional() @IsString() description?: string
}

export class ManualJournalDto {
  @IsString() reference: string
  @IsOptional() @IsString() description?: string
  @IsDateString() period: string
  @IsArray() @ValidateNested({ each: true }) @Type(() => JournalLineDto) lines: JournalLineDto[]
}
