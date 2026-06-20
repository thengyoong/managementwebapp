import { IsEmail, IsString, MinLength, IsOptional, IsUUID } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateUserDto {
  @ApiProperty({ example: 'staff@brand-a.com.my' })
  @IsEmail()
  email: string

  @ApiProperty({ example: 'Ahmad bin Ali' })
  @IsString()
  displayName: string

  @ApiProperty({ example: 'SecurePass@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  nationId?: string
}
