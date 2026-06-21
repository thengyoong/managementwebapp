import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { SalesService } from './sales.service'
import { CreatePromotionDto, UpdatePromotionDto, UpsertSalesTargetDto } from './sales.dto'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(private readonly svc: SalesService) {}

  @Get('revenue')
  async getRevenue(
    @Query('outletId') outletId?: string,
    @Query('date') date?: string,
    @Query('period') period = 'day',
  ): Promise<any> {
    return this.svc.getRevenueSummary(outletId, date ?? new Date().toISOString().slice(0, 10), period)
  }

  @Get('voids')
  async getVoids(
    @Query('outletId') outletId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<any> {
    const today = new Date().toISOString().slice(0, 10)
    return this.svc.getVoidAnalytics(outletId, from ?? today, to ?? today)
  }

  @Get('promotions')
  async listPromotions(
    @Query('brandId') brandId: string,
    @Query('outletId') outletId?: string,
  ): Promise<any[]> {
    return this.svc.listPromotions(brandId, outletId)
  }

  @Post('promotions')
  async createPromotion(@Body() dto: CreatePromotionDto, @CurrentUser() user: any): Promise<any> {
    return this.svc.createPromotion(dto, user?.sub ?? 'system')
  }

  @Patch('promotions/:id')
  async updatePromotion(@Param('id') id: string, @Body() dto: UpdatePromotionDto): Promise<any> {
    return this.svc.updatePromotion(id, dto)
  }

  @Delete('promotions/:id')
  async deletePromotion(@Param('id') id: string): Promise<any> {
    return this.svc.deletePromotion(id)
  }

  @Get('targets/actuals')
  async getTargetsWithActuals(
    @Query('brandId') brandId: string,
    @Query('year') year?: string,
  ): Promise<any[]> {
    return this.svc.getTargetsWithActuals(brandId, parseInt(year ?? String(new Date().getFullYear())))
  }

  @Get('targets')
  async listTargets(
    @Query('brandId') brandId: string,
    @Query('year') year?: string,
  ): Promise<any[]> {
    return this.svc.listTargets(brandId, parseInt(year ?? String(new Date().getFullYear())))
  }

  @Post('targets')
  async upsertTarget(@Body() dto: UpsertSalesTargetDto, @CurrentUser() user: any): Promise<any> {
    return this.svc.upsertTarget(dto, user?.sub ?? 'system')
  }
}
