import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { GrnService } from './grn.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('grn')
@ApiBearerAuth()
@Controller({ path: 'scm/grn', version: '1' })
export class GrnController {
  constructor(private readonly svc: GrnService) {}

  @Get()
  list(@Query('outletId') outletId: string) {
    return this.svc.list(outletId)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id)
  }

  @Get(':id/match')
  threeWayMatch(@Param('id') id: string) {
    return this.svc.threeWayMatch(id)
  }

  @Post()
  create(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.create({ ...body, receivedBy: user?.sub })
  }

  @Patch(':id/confirm')
  confirm(@Param('id') id: string) {
    return this.svc.confirm(id)
  }
}
