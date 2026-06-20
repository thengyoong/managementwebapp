import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateAccountDto } from './dto/create-account.dto'
import { AccountType } from '@prisma/client'

// Standard Malaysian F&B Chart of Accounts
const MY_DEFAULT_ACCOUNTS = [
  // Assets
  { code: '1000', name: 'Cash in Hand', type: AccountType.asset, subType: 'current' },
  { code: '1010', name: 'Cash at Bank', type: AccountType.asset, subType: 'current' },
  { code: '1020', name: 'Credit Card Receivable', type: AccountType.asset, subType: 'current' },
  { code: '1030', name: 'eWallet Receivable', type: AccountType.asset, subType: 'current' },
  { code: '1100', name: 'Accounts Receivable', type: AccountType.asset, subType: 'current' },
  { code: '1200', name: 'Inventory - F&B', type: AccountType.asset, subType: 'current' },
  { code: '1500', name: 'Property & Equipment', type: AccountType.asset, subType: 'fixed' },
  { code: '1510', name: 'Accumulated Depreciation', type: AccountType.asset, subType: 'fixed' },
  // Liabilities
  { code: '2000', name: 'Accounts Payable', type: AccountType.liability, subType: 'current' },
  { code: '2010', name: 'SST Payable', type: AccountType.liability, subType: 'current' },
  { code: '2020', name: 'Service Charge Payable', type: AccountType.liability, subType: 'current' },
  { code: '2030', name: 'EPF Payable', type: AccountType.liability, subType: 'current' },
  { code: '2040', name: 'SOCSO Payable', type: AccountType.liability, subType: 'current' },
  { code: '2100', name: 'Deferred Revenue', type: AccountType.liability, subType: 'current' },
  // Equity
  { code: '3000', name: 'Paid-Up Capital', type: AccountType.equity, subType: null },
  { code: '3100', name: 'Retained Earnings', type: AccountType.equity, subType: null },
  // Revenue
  { code: '4000', name: 'Food Revenue', type: AccountType.revenue, subType: 'operating' },
  { code: '4010', name: 'Beverage Revenue', type: AccountType.revenue, subType: 'operating' },
  { code: '4020', name: 'Alcohol Revenue', type: AccountType.revenue, subType: 'operating' },
  { code: '4030', name: 'Delivery Revenue', type: AccountType.revenue, subType: 'operating' },
  { code: '4040', name: 'Other Revenue', type: AccountType.revenue, subType: 'operating' },
  // Expenses
  { code: '5000', name: 'Cost of Food', type: AccountType.expense, subType: 'cogs' },
  { code: '5010', name: 'Cost of Beverage', type: AccountType.expense, subType: 'cogs' },
  { code: '5020', name: 'Cost of Alcohol', type: AccountType.expense, subType: 'cogs' },
  { code: '6000', name: 'Salaries & Wages', type: AccountType.expense, subType: 'opex' },
  { code: '6010', name: 'EPF Contribution', type: AccountType.expense, subType: 'opex' },
  { code: '6020', name: 'SOCSO Contribution', type: AccountType.expense, subType: 'opex' },
  { code: '6100', name: 'Rental Expense', type: AccountType.expense, subType: 'opex' },
  { code: '6110', name: 'Utilities', type: AccountType.expense, subType: 'opex' },
  { code: '6120', name: 'Depreciation', type: AccountType.expense, subType: 'opex' },
  { code: '6200', name: 'Marketing & Promotions', type: AccountType.expense, subType: 'opex' },
  { code: '6900', name: 'Other Expenses', type: AccountType.expense, subType: 'opex' },
]

@Injectable()
export class AccountsService {
  constructor(private prisma: PrismaService) {}

  async findAll(brandId: string, type?: AccountType) {
    return this.prisma.account.findMany({
      where: { brandId, ...(type && { type }), isActive: true },
      orderBy: [{ type: 'asc' }, { code: 'asc' }],
    })
  }

  async findOne(id: string) {
    const account = await this.prisma.account.findUnique({ where: { id } })
    if (!account) throw new NotFoundException('Account not found')
    return account
  }

  async findByCode(brandId: string, code: string) {
    return this.prisma.account.findUnique({ where: { brandId_code: { brandId, code } } })
  }

  async create(brandId: string, dto: CreateAccountDto) {
    const existing = await this.prisma.account.findUnique({
      where: { brandId_code: { brandId, code: dto.code } },
    })
    if (existing) throw new ConflictException(`Account code ${dto.code} already exists`)

    return this.prisma.account.create({ data: { brandId, ...dto } })
  }

  async seedDefaultAccounts(brandId: string) {
    const existing = await this.prisma.account.count({ where: { brandId } })
    if (existing > 0) return { seeded: 0, message: 'Accounts already exist for this brand' }

    await this.prisma.account.createMany({
      data: MY_DEFAULT_ACCOUNTS.map((a) => ({ brandId, ...a })),
      skipDuplicates: true,
    })

    return { seeded: MY_DEFAULT_ACCOUNTS.length }
  }

  async getTrialBalance(brandId: string, periodStart: Date, periodEnd: Date) {
    const accounts = await this.prisma.account.findMany({
      where: { brandId, isActive: true },
      include: {
        journalLines: {
          where: {
            journal: {
              period: { gte: periodStart, lte: periodEnd },
              status: 'posted',
            },
          },
        },
      },
      orderBy: [{ type: 'asc' }, { code: 'asc' }],
    })

    return accounts.map((acc) => {
      const totalDebit = acc.journalLines.reduce((s, l) => s + Number(l.debit), 0)
      const totalCredit = acc.journalLines.reduce((s, l) => s + Number(l.credit), 0)
      return {
        id: acc.id,
        code: acc.code,
        name: acc.name,
        type: acc.type,
        subType: acc.subType,
        debit: totalDebit,
        credit: totalCredit,
        balance: totalDebit - totalCredit,
      }
    }).filter((a) => a.debit !== 0 || a.credit !== 0)
  }
}
