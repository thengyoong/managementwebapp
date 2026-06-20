import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { ReservationsService } from './reservations.service'
import { CreateReservationDto, UpdateReservationStatusDto } from './dto/reservations.dto'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('Reservations')
@ApiBearerAuth()
@Controller('ops/reservations')
export class ReservationsController {
  constructor(private readonly service: ReservationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create reservation' })
  create(@Body() dto: CreateReservationDto, @CurrentUser() user: any) {
    return this.service.create(dto, user?.id)
  }

  @Get()
  @ApiOperation({ summary: 'List reservations for an outlet, optionally filtered by date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'outletId', required: true })
  @ApiQuery({ name: 'date', required: false })
  list(@Query('outletId') outletId: string, @Query('date') date?: string) {
    return this.service.list(outletId, date)
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update reservation status (confirm → seat → complete / no-show / cancel)' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateReservationStatusDto) {
    return this.service.updateStatus(id, dto)
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel reservation' })
  cancel(@Param('id') id: string) {
    return this.service.cancel(id)
  }
}
