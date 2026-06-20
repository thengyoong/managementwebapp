-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('asset', 'liability', 'equity', 'revenue', 'expense');

-- CreateEnum
CREATE TYPE "JournalStatus" AS ENUM ('posted', 'reversed');

-- CreateEnum
CREATE TYPE "TaxType" AS ENUM ('sst', 'service_charge', 'gst', 'vat');

-- CreateEnum
CREATE TYPE "VendorInvoiceStatus" AS ENUM ('pending', 'approved', 'paid', 'disputed');

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "brand_id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" "AccountType" NOT NULL,
    "sub_type" VARCHAR(50),
    "parent_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_events" (
    "id" BIGSERIAL NOT NULL,
    "event_id" UUID NOT NULL,
    "event_type" VARCHAR(100) NOT NULL,
    "aggregate_id" UUID NOT NULL,
    "aggregate_type" VARCHAR(50) NOT NULL,
    "outlet_id" UUID,
    "brand_id" UUID,
    "nation_id" UUID,
    "payload" JSONB NOT NULL,
    "occurred_at" TIMESTAMPTZ NOT NULL,
    "recorded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recorded_by" UUID,

    CONSTRAINT "financial_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" UUID NOT NULL,
    "event_id" UUID,
    "reference" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "currency" CHAR(3) NOT NULL DEFAULT 'MYR',
    "fx_rate" DECIMAL(12,6) NOT NULL DEFAULT 1,
    "period" DATE NOT NULL,
    "status" "JournalStatus" NOT NULL DEFAULT 'posted',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_lines" (
    "id" UUID NOT NULL,
    "journal_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "debit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "credit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "outlet_id" UUID,
    "description" TEXT,

    CONSTRAINT "journal_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_rates" (
    "id" UUID NOT NULL,
    "nation_id" UUID NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "type" "TaxType" NOT NULL,
    "rate" DECIMAL(5,4) NOT NULL,
    "applies_to" TEXT[],
    "valid_from" DATE NOT NULL,
    "valid_until" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_invoices" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "po_id" UUID,
    "invoice_number" VARCHAR(100) NOT NULL,
    "invoice_date" DATE NOT NULL,
    "due_date" DATE NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "tax_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "currency_code" CHAR(3) NOT NULL DEFAULT 'MYR',
    "status" "VendorInvoiceStatus" NOT NULL DEFAULT 'pending',
    "approved_by" UUID,
    "paid_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "accounts_brand_id_type_idx" ON "accounts"("brand_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_brand_id_code_key" ON "accounts"("brand_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "financial_events_event_id_key" ON "financial_events"("event_id");

-- CreateIndex
CREATE INDEX "financial_events_aggregate_id_aggregate_type_idx" ON "financial_events"("aggregate_id", "aggregate_type");

-- CreateIndex
CREATE INDEX "financial_events_event_type_occurred_at_idx" ON "financial_events"("event_type", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "financial_events_outlet_id_occurred_at_idx" ON "financial_events"("outlet_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "journal_entries_period_idx" ON "journal_entries"("period");

-- CreateIndex
CREATE INDEX "journal_entries_reference_idx" ON "journal_entries"("reference");

-- CreateIndex
CREATE INDEX "journal_lines_journal_id_idx" ON "journal_lines"("journal_id");

-- CreateIndex
CREATE INDEX "journal_lines_account_id_idx" ON "journal_lines"("account_id");

-- CreateIndex
CREATE INDEX "tax_rates_nation_id_is_active_idx" ON "tax_rates"("nation_id", "is_active");

-- CreateIndex
CREATE INDEX "vendor_invoices_outlet_id_status_idx" ON "vendor_invoices"("outlet_id", "status");

-- CreateIndex
CREATE INDEX "vendor_invoices_due_date_idx" ON "vendor_invoices"("due_date");

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_events" ADD CONSTRAINT "financial_events_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "financial_events"("event_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journal_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_nation_id_fkey" FOREIGN KEY ("nation_id") REFERENCES "nations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_invoices" ADD CONSTRAINT "vendor_invoices_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
