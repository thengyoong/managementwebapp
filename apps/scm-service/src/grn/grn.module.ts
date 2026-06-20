import { Module } from '@nestjs/common'
import { GrnController } from './grn.controller'
import { GrnService } from './grn.service'
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module'
import { InventoryModule } from '../inventory/inventory.module'

@Module({ imports: [PurchaseOrdersModule, InventoryModule], controllers: [GrnController], providers: [GrnService] })
export class GrnModule {}
