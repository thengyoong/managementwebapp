import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { DatabaseModule } from './database/database.module'
import { AuthGuardModule } from './auth/auth-guard.module'
import { NationsModule } from './nations/nations.module'
import { BrandsModule } from './brands/brands.module'
import { RegionsModule } from './regions/regions.module'
import { OutletsModule } from './outlets/outlets.module'
import { StationsModule } from './stations/stations.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthGuardModule,
    NationsModule,
    BrandsModule,
    RegionsModule,
    OutletsModule,
    StationsModule,
  ],
})
export class AppModule {}
