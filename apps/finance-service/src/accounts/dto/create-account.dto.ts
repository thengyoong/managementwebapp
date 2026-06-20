import { IsString, IsEnum, IsOptional } from 'class-validator'
import { AccountType } from '@prisma/client'

export class CreateAccountDto {
  @IsString() code: string
  @IsString() name: string
  @IsEnum(AccountType) type: AccountType
  @IsOptional() @IsString() subType?: string
  @IsOptional() @IsString() parentId?: string
}
