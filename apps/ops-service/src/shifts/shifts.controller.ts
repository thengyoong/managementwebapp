import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { ShiftsService } from './shifts.service'
import { OpenShiftDto, CloseShiftDto } from './dto/shifts.dto'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('Shifts')
@ApiBearerAuth()
@Controller('ops/shifts')
export class ShiftsController {
  constructor(private readonly service: ShiftsService) {}

  @Post('open')
  @ApiOperation({ summary: 'Open a new shift' })
  open(@Body() dto: OpenShiftDto, @CurrentUser() user: any) {
    return this.service.openShift(dto, user?.id)
  }

  @Post(':id/close')
  @ApiOperation({ summary: 'Close shift and compute Z-report totals' })
  close(@Param('id') id: string, @Body() dto: CloseShiftDto, @CurrentUser() user: any) {
    return this.service.closeShift(id, dto, user?.id)
  }

  @Get(':id/z-report')
  @ApiOperation({ summary: 'Get Z-report for a closed shift' })
  zReport(@Param('id') id: string) {
    return this.service.getZReport(id)
  }

  @Get('current')
  @ApiOperation({ summary: 'Get the currently open shift for an outlet' })
  @ApiQuery({ name: 'outletId', required: true })
  current(@Query('outletId') outletId: string) {
    return this.service.getOpenShift(outletId)
  }
}
