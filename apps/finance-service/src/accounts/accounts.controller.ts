import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { AccountsService } from './accounts.service'
import { CreateAccountDto } from './dto/create-account.dto'
import { AccountType } from '@prisma/client'

@ApiTags('accounts')
@ApiBearerAuth()
@Controller({ path: 'finance/accounts', version: '1' })
export class AccountsController {
  constructor(private readonly svc: AccountsService) {}

  @Get()
  findAll(@Query('brandId') brandId: string, @Query('type') type?: AccountType) {
    return this.svc.findAll(brandId, type)
  }

  @Get('trial-balance')
  trialBalance(
    @Query('brandId') brandId: string,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.svc.getTrialBalance(brandId, new Date(from), new Date(to))
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id)
  }

  @Post()
  create(@Query('brandId') brandId: string, @Body() dto: CreateAccountDto) {
    return this.svc.create(brandId, dto)
  }

  @Post('seed')
  seed(@Query('brandId') brandId: string) {
    return this.svc.seedDefaultAccounts(brandId)
  }
}
