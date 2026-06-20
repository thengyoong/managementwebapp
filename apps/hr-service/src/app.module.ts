import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { TerminusModule } from '@nestjs/terminus'
import { APP_GUARD } from '@nestjs/core'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'
import { DepartmentsModule } from './departments/departments.module'
import { EmployeesModule } from './employees/employees.module'
import { LeaveModule } from './leave/leave.module'
import { AttendanceModule } from './attendance/attendance.module'
import { PayrollModule } from './payroll/payroll.module'
import { HealthModule } from './health/health.module'
import { SchedulingModule } from './scheduling/scheduling.module'
import { PublicHolidaysModule } from './public-holidays/public-holidays.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TerminusModule,
    DatabaseModule,
    AuthModule,
    DepartmentsModule,
    EmployeesModule,
    LeaveModule,
    AttendanceModule,
    PayrollModule,
    HealthModule,
    SchedulingModule,
    PublicHolidaysModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
