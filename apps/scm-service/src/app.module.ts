import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { HealthModule } from './health/health.module'
import { IngredientsModule } from './ingredients/ingredients.module'
import { InventoryModule } from './inventory/inventory.module'
import { RecipesModule } from './recipes/recipes.module'
import { WasteModule } from './waste/waste.module'
import { VendorsModule } from './vendors/vendors.module'
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module'
import { GrnModule } from './grn/grn.module'
import { APP_GUARD } from '@nestjs/core'
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    IngredientsModule,
    InventoryModule,
    RecipesModule,
    WasteModule,
    VendorsModule,
    PurchaseOrdersModule,
    GrnModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
