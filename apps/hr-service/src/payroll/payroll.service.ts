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

  async createRun(nationId: string, brandId: string, periodStart: string, periodEnd: string, runBy: string): Promise<any> {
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

  async getRunWithItems(runId: string): Promise<any> {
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

  async listRuns(nationId: string, brandId?: string): Promise<any[]> {
    return this.prisma.payrollRun.findMany({
      where: { nationId, ...(brandId && { brandId }) },
      orderBy: { periodStart: 'desc' },
      take: 24,
    })
  }

  async approveRun(id: string, approverId: string): Promise<any> {
    const run = await this.prisma.payrollRun.findUnique({ where: { id } })
    if (!run) throw new NotFoundException('Payroll run not found')
    if (run.status !== 'draft') throw new BadRequestException('Only draft runs can be approved')
    return this.prisma.payrollRun.update({ where: { id }, data: { status: 'approved', approvedBy: approverId } })
  }

  async getPayslip(runId: string, employeeId: string): Promise<any> {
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

  async generatePayslipHtml(runId: string, employeeId: string): Promise<string> {
    const item = await this.getPayslip(runId, employeeId)
    const emp = item.employee as any
    const run = item.run as any
    const d = (item.deductions ?? {}) as Record<string, number>
    const ec = (item.employerContributions ?? {}) as Record<string, number>
    const periodLabel = new Date(run.periodStart).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })
    const totalDed = Object.values(d).reduce((s, v) => s + Number(v), 0)

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Payslip — ${emp.fullName}</title>
<style>
  body{font-family:Arial,sans-serif;font-size:13px;color:#1a1a1a;margin:0;padding:32px}
  h1{font-size:18px;margin:0 0 4px}
  .header{display:flex;justify-content:space-between;margin-bottom:24px}
  .badge{background:#1e3a5f;color:#fff;padding:4px 12px;border-radius:4px;font-size:11px;font-weight:bold}
  table{width:100%;border-collapse:collapse;margin-bottom:16px}
  th{background:#f4f6f8;text-align:left;padding:6px 10px;font-size:11px;color:#555}
  td{padding:6px 10px;border-bottom:1px solid #eee}
  .total-row td{font-weight:bold;background:#fafafa}
  .net-box{background:#1e3a5f;color:#fff;padding:16px;border-radius:6px;text-align:right;margin-top:8px}
  .net-box .amount{font-size:28px;font-weight:bold}
  @media print{body{padding:16px}.no-print{display:none}}
</style></head><body>
<div class="header">
  <div>
    <h1>PAYSLIP</h1>
    <div style="color:#555;font-size:12px">${periodLabel}</div>
  </div>
  <div class="badge">CONFIDENTIAL</div>
</div>

<table>
  <tr><th colspan="2">Employee Information</th></tr>
  <tr><td style="width:160px;color:#555">Name</td><td><strong>${emp.fullName}</strong></td></tr>
  <tr><td style="color:#555">Employee No.</td><td>${emp.empNumber ?? '—'}</td></tr>
  <tr><td style="color:#555">Position</td><td>${emp.position?.title ?? '—'}</td></tr>
  <tr><td style="color:#555">Department</td><td>${emp.department?.name ?? '—'}</td></tr>
</table>

<table>
  <tr><th>Earnings</th><th style="text-align:right">Amount (MYR)</th></tr>
  <tr><td>Basic Pay</td><td style="text-align:right">${Number(item.basicPay).toFixed(2)}</td></tr>
  ${Number(item.overtimePay) > 0 ? `<tr><td>Overtime Pay</td><td style="text-align:right">${Number(item.overtimePay).toFixed(2)}</td></tr>` : ''}
  <tr class="total-row"><td>Gross Pay</td><td style="text-align:right">${Number(item.grossPay).toFixed(2)}</td></tr>
</table>

<table>
  <tr><th>Deductions</th><th style="text-align:right">Amount (MYR)</th></tr>
  ${d.epf_employee ? `<tr><td>EPF (Employee 11%)</td><td style="text-align:right">${Number(d.epf_employee).toFixed(2)}</td></tr>` : ''}
  ${d.socso_employee ? `<tr><td>SOCSO (Employee 0.5%)</td><td style="text-align:right">${Number(d.socso_employee).toFixed(2)}</td></tr>` : ''}
  ${d.eis_employee ? `<tr><td>EIS (Employee 0.2%)</td><td style="text-align:right">${Number(d.eis_employee).toFixed(2)}</td></tr>` : ''}
  ${d.pcb ? `<tr><td>PCB / Income Tax (MTD)</td><td style="text-align:right">${Number(d.pcb).toFixed(2)}</td></tr>` : ''}
  <tr class="total-row"><td>Total Deductions</td><td style="text-align:right">${totalDed.toFixed(2)}</td></tr>
</table>

<table>
  <tr><th>Employer Contributions (informational)</th><th style="text-align:right">Amount (MYR)</th></tr>
  ${ec.epf_employer ? `<tr><td>EPF (Employer 13%)</td><td style="text-align:right">${Number(ec.epf_employer).toFixed(2)}</td></tr>` : ''}
  ${ec.socso_employer ? `<tr><td>SOCSO (Employer 1.75%)</td><td style="text-align:right">${Number(ec.socso_employer).toFixed(2)}</td></tr>` : ''}
  ${ec.eis_employer ? `<tr><td>EIS (Employer 0.2%)</td><td style="text-align:right">${Number(ec.eis_employer).toFixed(2)}</td></tr>` : ''}
</table>

<div class="net-box">
  <div style="font-size:12px;margin-bottom:4px;opacity:0.8">NET PAY</div>
  <div class="amount">MYR ${Number(item.netPay).toFixed(2)}</div>
</div>

<div class="no-print" style="margin-top:24px;text-align:center">
  <button onclick="window.print()" style="background:#1e3a5f;color:#fff;border:none;padding:10px 32px;border-radius:6px;font-size:14px;cursor:pointer">Print / Save as PDF</button>
</div>
</body></html>`
  }

  async generateBankExportCsv(runId: string): Promise<string> {
    const run = await this.prisma.payrollRun.findUnique({
      where: { id: runId },
      include: {
        items: {
          include: {
            employee: { select: { empNumber: true, fullName: true, bankAccount: true } },
          },
        },
      },
    })
    if (!run) throw new NotFoundException('Payroll run not found')
    if (!['approved', 'paid'].includes(run.status)) {
      throw new BadRequestException('Only approved or paid runs can be exported')
    }

    const period = new Date(run.periodStart).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })
    const rows = [
      `Payroll Bank Export — ${period}`,
      `Run ID: ${run.id}`,
      `Generated: ${new Date().toLocaleString('en-MY')}`,
      '',
      'Employee No.,Employee Name,Bank,Account Number,Net Pay (MYR)',
    ]

    for (const item of run.items) {
      const emp = item.employee
      const bank = (emp.bankAccount as any) ?? {}
      const empNo = emp.empNumber ?? ''
      const name = `"${emp.fullName.replace(/"/g, '""')}"`
      const bankName = `"${(bank.bankName ?? '').replace(/"/g, '""')}"`
      const accNum = bank.accountNumber ?? ''
      const netPay = Number(item.netPay).toFixed(2)
      rows.push(`${empNo},${name},${bankName},${accNum},${netPay}`)
    }

    rows.push('')
    rows.push(`Total Net Pay,,,,"${run.items.reduce((s, i) => s + Number(i.netPay), 0).toFixed(2)}"`)

    return rows.join('\r\n')
  }

  async markPaid(runId: string, userId: string): Promise<any> {
    const run = await this.prisma.payrollRun.findUnique({ where: { id: runId } })
    if (!run) throw new NotFoundException('Payroll run not found')
    if (run.status !== 'approved') throw new BadRequestException('Only approved runs can be marked as paid')
    return this.prisma.payrollRun.update({
      where: { id: runId },
      data: { status: 'paid', paidAt: new Date() },
    })
  }

  async lockRun(runId: string): Promise<any> {
    const run = await this.prisma.payrollRun.findUnique({ where: { id: runId } })
    if (!run) throw new NotFoundException('Payroll run not found')
    if (run.status !== 'paid') throw new BadRequestException('Only paid runs can be locked')
    return this.prisma.payrollRun.update({ where: { id: runId }, data: { status: 'locked' } })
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
