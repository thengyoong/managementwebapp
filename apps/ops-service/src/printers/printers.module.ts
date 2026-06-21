import { Module } from '@nestjs/common'
import { PrintersController } from './printers.controller'
import { PrintersService } from './printers.service'
import { DatabaseModule } from '../database/database.module'

@Module({
  imports: [DatabaseModule],
  controllers: [PrintersController],
  providers: [PrintersService],
})
export class PrintersModule {}
