import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { IngredientsService } from './ingredients.service'

@ApiTags('ingredients')
@ApiBearerAuth()
@Controller({ path: 'scm/ingredients', version: '1' })
export class IngredientsController {
  constructor(private readonly svc: IngredientsService) {}

  @Get()
  list(@Query('brandId') brandId: string, @Query('category') category?: string) {
    return this.svc.list(brandId, category)
  }

  @Get('categories')
  categories(@Query('brandId') brandId: string) {
    return this.svc.categories(brandId)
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
