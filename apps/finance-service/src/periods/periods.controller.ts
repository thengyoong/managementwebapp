import { Controller, Get, Post, Delete, Body, Query, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PeriodsService } from './periods.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('periods')
@ApiBearerAuth()
@Controller({ path: 'finance/periods', version: '1' })
export class PeriodsController {
  constructor(private readonly svc: PeriodsService) {}

  @Get()
  list(@Query('brandId') brandId: string) {
    return this.svc.list(brandId)
  }

  @Post('lock')
  lock(@Body() body: { brandId: string; year: number; month: number }, @CurrentUser() user: any) {
    return this.svc.lock(body.brandId, body.year, body.month, user?.sub ?? 'system')
  }

  @Post('unlock')
  unlock(@Body() body: { brandId: string; year: number; month: number }) {
    return this.svc.unlock(body.brandId, body.year, body.month)
  }

  @Get('status')
  status(@Query('brandId') brandId: string, @Query('year') year: string, @Query('month') month: string) {
    return this.svc.getStatus(brandId, Number(year), Number(month))
  }
}
