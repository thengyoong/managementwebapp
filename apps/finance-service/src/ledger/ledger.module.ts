import { Module } from '@nestjs/common'
import { LedgerController } from './ledger.controller'
import { LedgerService } from './ledger.service'
import { AccountsModule } from '../accounts/accounts.module'

@Module({
  imports: [AccountsModule],
  controllers: [LedgerController],
  providers: [LedgerService],
  exports: [LedgerService],
})
export class LedgerModule {}
