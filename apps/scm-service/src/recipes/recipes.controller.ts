import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { RecipesService } from './recipes.service'

@ApiTags('recipes')
@ApiBearerAuth()
@Controller({ path: 'scm/recipes', version: '1' })
export class RecipesController {
  constructor(private readonly svc: RecipesService) {}

  @Get()
  list(@Query('brandId') brandId: string) {
    return this.svc.list(brandId)
  }

  @Get('menu-item/:menuItemId')
  byMenuItem(@Param('menuItemId') menuItemId: string) {
    return this.svc.findByMenuItem(menuItemId)
  }

  @Get('menu-item/:menuItemId/cost')
  cost(@Param('menuItemId') menuItemId: string, @Query('outletId') outletId: string) {
    return this.svc.costRecipe(menuItemId, outletId)
  }

  @Put('menu-item/:menuItemId')
  upsert(@Param('menuItemId') menuItemId: string, @Body() body: any) {
    return this.svc.upsert(menuItemId, body)
  }
}
