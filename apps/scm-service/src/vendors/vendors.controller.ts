import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { VendorsService } from './vendors.service'

@ApiTags('vendors')
@ApiBearerAuth()
@Controller({ path: 'scm/vendors', version: '1' })
export class VendorsController {
  constructor(private readonly svc: VendorsService) {}

  @Get()
  list(@Query('nationId') nationId: string, @Query('all') all?: string) {
    return this.svc.list(nationId, all !== 'true')
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id)
  }

  @Post()
  create(@Body() body: any) {
    return this.svc.create(body)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.svc.update(id, body)
  }
}
