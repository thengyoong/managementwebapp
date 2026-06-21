import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { TerminusModule } from '@nestjs/terminus'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'
import { HealthController } from './health/health.controller'
import { MenusModule } from './menus/menus.module'
import { TablesModule } from './tables/tables.module'
import { OrdersModule } from './orders/orders.module'
import { KdsModule } from './kds/kds.module'
import { ReservationsModule } from './reservations/reservations.module'
import { ShiftsModule } from './shifts/shifts.module'
import { SalesModule } from './sales/sales.module'
import { PrintersModule } from './printers/printers.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    EventEmitterModule.forRoot(),
    TerminusModule,
    DatabaseModule,
    AuthModule,
    MenusModule,
    TablesModule,
    OrdersModule,
    KdsModule,
    ReservationsModule,
    ShiftsModule,
    SalesModule,
    PrintersModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
