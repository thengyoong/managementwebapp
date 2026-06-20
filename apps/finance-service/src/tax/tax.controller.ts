import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { TaxService } from './tax.service'
import { Public } from '../auth/decorators/public.decorator'

@ApiTags('tax')
@ApiBearerAuth()
@Controller({ path: 'finance/tax', version: '1' })
export class TaxController {
  constructor(private readonly svc: TaxService) {}

  @Get()
  getRates(@Query('nationId') nationId: string) {
    return this.svc.getTaxRates(nationId)
  }

  @Post('seed/my')
  seedMY(@Query('nationId') nationId: string) {
    return this.svc.seedMyTaxRates(nationId)
  }

  @Post('calculate')
  @Public()
  calculate(@Body() body: { subtotal: number }) {
    return this.svc.calculateMY(body.subtotal)
  }
}
