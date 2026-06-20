import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PublicHolidaysService } from './public-holidays.service'
import { Public } from '../auth/decorators/public.decorator'

@ApiTags('public-holidays')
@ApiBearerAuth()
@Controller({ path: 'hr/public-holidays', version: '1' })
export class PublicHolidaysController {
  constructor(private readonly svc: PublicHolidaysService) {}

  @Get()
  list(@Query('nationId') nationId: string, @Query('year') year?: string) {
    return this.svc.list(nationId, year ? +year : undefined)
  }

  @Get('check')
  isHoliday(@Query('nationId') nationId: string, @Query('date') date: string) {
    return this.svc.isHoliday(nationId, date)
  }

  @Post('seed-my')
  seedMY(@Body() body: { nationId: string; year?: number }) {
    return this.svc.seedMY(body.nationId, body.year)
  }

  @Post()
  create(@Body() body: any) {
    return this.svc.create(body)
  }
}
