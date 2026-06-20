import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TerminusModule } from '@nestjs/terminus'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { AccountsModule } from './accounts/accounts.module'
import { LedgerModule } from './ledger/ledger.module'
import { TaxModule } from './tax/tax.module'
import { CashModule } from './cash/cash.module'
import { HealthModule } from './health/health.module'
import { APP_GUARD } from '@nestjs/core'
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TerminusModule,
    DatabaseModule,
    AuthModule,
    AccountsModule,
    LedgerModule,
    TaxModule,
    CashModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
