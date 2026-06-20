import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

// Malaysia statutory rates (2024)
const EPF_EMPLOYEE_RATE = 0.11   // 11% employee contribution
const EPF_EMPLOYER_RATE = 0.13   // 13% employer contribution
const SOCSO_EMPLOYEE_CAP = 4000  // cap on SOCSO-eligible salary
const EIS_RATE = 0.002           // 0.2% each (employee + employer)

function calcEPF(grossSalary: number) {
  return {
    employee: Math.ceil(grossSalary * EPF_EMPLOYEE_RATE),
    employer: Math.ceil(grossSalary * EPF_EMPLOYER_RATE),
  }
}

function calcSOCSO(grossSalary: number) {
  const capped = Math.min(grossSalary, SOCSO_EMPLOYEE_CAP)
  return {
    employee: Math.ceil(capped * 0.005),
    employer: Math.ceil(capped * 0.0175),
  }
}

function calcEIS(grossSalary: number) {
  const capped = Math.min(grossSalary, SOCSO_EMPLOYEE_CAP)
  return {
    employee: Math.ceil(capped * EIS_RATE),
    employer: Math.ceil(capped * EIS_RATE),
  }
}

// PCB (monthly tax deduction) — simplified bracket for MY 2024
function calcPCB(annualSalary: number): number {
  if (annualSalary <= 5000) return 0
  if (annualSalary <= 20000) return Math.max(0, (annualSalary - 5000) * 0.01)
  if (annualSalary <= 35000) return 150 + (annualSalary - 20000) * 0.03
  if (annualSalary <= 50000) return 600 + (annualSalary - 35000) * 0.08
  if (annualSalary <= 70000) return 1800 + (annualSalary - 50000) * 0.13
  if (annualSalary <= 100000) return 4400 + (annualSalary - 70000) * 0.21
  return 10700 + (annualSalary - 100000) * 0.24
}

@Injectable()
export class PayrollService {
  constructor(private prisma: PrismaService) {}

  async createRun(nationId: string, brandId: string, periodStart: string, periodEnd: string, runBy: string) {
    const existing = await this.prisma.payrollRun.findFirst({
      where: { nationId, brandId, periodStart: new Date(periodStart), status: { in: ['draft', 'approved', 'paid'] } },
    })
    if (existing) throw new BadRequestException('Payroll run already exists for this period')

    const run = await this.prisma.payrollRun.create({
      data: { nationId, brandId, periodStart: new Date(periodStart), periodEnd: new Date(periodEnd), runBy },
    })

    // Auto-compute payroll items for all active employees in this brand
    const employees = await this.prisma.employee.findMany({
      where: { department: { brandId }, status: 'active' },
    })

    const items = []
    for (const emp of employees) {
      const item = this.computePayrollItem(emp, run.id)
      items.push(item)
    }

    if (items.length > 0) {
      await this.prisma.payrollItem.createMany({ data: items })
    }

    const [totalGross, totalNet] = items.reduce(
      ([g, n], i) => [g + i.grossPay, n + i.netPay],
      [0, 0],
    )

    return this.prisma.payrollRun.update({
      where: { id: run.id },
      data: { totalGross, totalNet },
      include: { items: true },
    })
  }

  async getRunWithItems(runId: string) {
    const run = await this.prisma.payrollRun.findUnique({
      where: { id: runId },
      include: {
        items: {
          include: { employee: { select: { fullName: true, empNumber: true } } },
        },
      },
    })
    if (!run) throw new NotFoundException('Payroll run not found')
    return run
  }

  async listRuns(nationId: string, brandId?: string) {
    return this.prisma.payrollRun.findMany({
      where: { nationId, ...(brandId && { brandId }) },
      orderBy: { periodStart: 'desc' },
      take: 24,
    })
  }

  async approveRun(id: string, approverId: string) {
    const run = await this.prisma.payrollRun.findUnique({ where: { id } })
    if (!run) throw new NotFoundException('Payroll run not found')
    if (run.status !== 'draft') throw new BadRequestException('Only draft runs can be approved')
    return this.prisma.payrollRun.update({ where: { id }, data: { status: 'approved', approvedBy: approverId } })
  }

  async getPayslip(runId: string, employeeId: string) {
    const item = await this.prisma.payrollItem.findUnique({
      where: { runId_employeeId: { runId, employeeId } },
      include: {
        employee: {
          include: {
            position: { select: { title: true } },
            department: { select: { name: true } },
          },
        },
        run: true,
      },
    })
    if (!item) throw new NotFoundException('Payslip not found')
    return item
  }

  private computePayrollItem(emp: any, runId: string) {
    const basicPay = Number(emp.baseSalary ?? 0)
    const grossPay = basicPay // OT and allowances can be added later

    const epf = calcEPF(grossPay)
    const socso = calcSOCSO(grossPay)
    const eis = calcEIS(grossPay)
    const pcbMonthly = Math.round(calcPCB(grossPay * 12) / 12)

    const deductions = {
      epf_employee: epf.employee,
      socso_employee: socso.employee,
      eis_employee: eis.employee,
      pcb: pcbMonthly,
    }

    const totalDeductions = Object.values(deductions).reduce((s, v) => s + v, 0)
    const netPay = grossPay - totalDeductions

    return {
      runId,
      employeeId: emp.id,
      basicPay,
      overtimePay: 0,
      allowances: {},
      deductions,
      employerContributions: {
        epf_employer: epf.employer,
        socso_employer: socso.employer,
        eis_employer: eis.employer,
      },
      grossPay,
      netPay: Math.max(0, netPay),
    }
  }
}
