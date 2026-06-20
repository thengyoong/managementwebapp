import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { MenusService } from './menus.service'
import { CreateMenuDto } from './dto/create-menu.dto'
import { UpdateMenuItemDto, SetItemAvailabilityDto, SetOutletPriceDto } from './dto/update-item.dto'
import { Public } from '../auth/decorators/public.decorator'

@ApiTags('Menus')
@ApiBearerAuth()
@Controller('ops/menus')
export class MenusController {
  constructor(private readonly service: MenusService) {}

  @Post()
  @ApiOperation({ summary: 'Create menu with categories and items' })
  create(@Body() dto: CreateMenuDto) {
    return this.service.createMenu(dto)
  }

  @Get()
  @ApiOperation({ summary: 'List menus, optionally filtered by outlet' })
  @ApiQuery({ name: 'outletId', required: false })
  list(@Query('outletId') outletId?: string) {
    return this.service.listMenus(outletId)
  }

  @Get('outlet/:outletId')
  @Public()
  @ApiOperation({ summary: 'Get effective menu for an outlet (with price overrides applied)' })
  getOutletMenu(@Param('outletId') outletId: string) {
    return this.service.getOutletMenu(outletId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single menu' })
  getOne(@Param('id') id: string) {
    return this.service.getMenu(id)
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activate a menu' })
  activate(@Param('id') id: string) {
    return this.service.activateMenu(id)
  }

  @Patch(':id/archive')
  @ApiOperation({ summary: 'Archive a menu' })
  archive(@Param('id') id: string) {
    return this.service.archiveMenu(id)
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Update menu item' })
  updateItem(@Param('id') id: string, @Body() dto: UpdateMenuItemDto) {
    return this.service.updateItem(id, dto)
  }

  @Patch('items/:id/availability')
  @ApiOperation({ summary: 'Set item availability (86 toggle)' })
  setAvailability(@Param('id') id: string, @Body() dto: SetItemAvailabilityDto) {
    return this.service.setItemAvailability(id, dto)
  }

  @Post('items/:menuItemId/outlet-price/:outletId')
  @ApiOperation({ summary: 'Set outlet-specific price for an item' })
  setPrice(
    @Param('outletId') outletId: string,
    @Param('menuItemId') menuItemId: string,
    @Body() dto: SetOutletPriceDto,
  ) {
    return this.service.setOutletPrice(outletId, menuItemId, dto)
  }

  @Delete('items/:menuItemId/outlet-price/:outletId')
  @ApiOperation({ summary: 'Remove outlet price override' })
  removePrice(@Param('outletId') outletId: string, @Param('menuItemId') menuItemId: string) {
    return this.service.removeOutletPrice(outletId, menuItemId)
  }
}
