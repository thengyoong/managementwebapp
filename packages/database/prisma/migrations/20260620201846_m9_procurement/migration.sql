-- CreateEnum
CREATE TYPE "POStatus" AS ENUM ('draft', 'submitted', 'approved', 'partially_received', 'received', 'cancelled');

-- CreateEnum
CREATE TYPE "GRNStatus" AS ENUM ('draft', 'confirmed');

-- CreateTable
CREATE TABLE "vendors" (
    "id" UUID NOT NULL,
    "nation_id" UUID NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "type" VARCHAR(30),
    "payment_terms_days" INTEGER NOT NULL DEFAULT 30,
    "currency_code" CHAR(3) NOT NULL DEFAULT 'MYR',
    "contact" JSONB,
    "address" JSONB,
    "tax_id" VARCHAR(50),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_orders" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "po_number" VARCHAR(30) NOT NULL,
    "status" "POStatus" NOT NULL DEFAULT 'draft',
    "required_by" DATE,
    "total_amount" DECIMAL(12,2),
    "currency_code" CHAR(3) NOT NULL DEFAULT 'MYR',
    "notes" TEXT,
    "approved_by" UUID,
    "approved_at" TIMESTAMPTZ,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "po_lines" (
    "id" UUID NOT NULL,
    "po_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "quantity" DECIMAL(10,3) NOT NULL,
    "unit" VARCHAR(20) NOT NULL,
    "unit_price" DECIMAL(10,4) NOT NULL,
    "line_total" DECIMAL(12,2) NOT NULL,
    "received_qty" DECIMAL(10,3) NOT NULL DEFAULT 0,

    CONSTRAINT "po_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_receipt_notes" (
    "id" UUID NOT NULL,
    "po_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "grn_number" VARCHAR(30) NOT NULL,
    "status" "GRNStatus" NOT NULL DEFAULT 'draft',
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "received_by" UUID,
    "delivery_note" VARCHAR(100),
    "notes" TEXT,

    CONSTRAINT "goods_receipt_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grn_lines" (
    "id" UUID NOT NULL,
    "grn_id" UUID NOT NULL,
    "po_line_id" UUID,
    "ingredient_id" UUID NOT NULL,
    "received_qty" DECIMAL(10,3) NOT NULL,
    "batch_number" VARCHAR(50),
    "expiry_date" DATE,
    "unit_cost" DECIMAL(10,4) NOT NULL,
    "is_accepted" BOOLEAN NOT NULL DEFAULT true,
    "rejection_reason" TEXT,

    CONSTRAINT "grn_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vendors_code_key" ON "vendors"("code");

-- CreateIndex
CREATE INDEX "vendors_nation_id_is_active_idx" ON "vendors"("nation_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_orders_po_number_key" ON "purchase_orders"("po_number");

-- CreateIndex
CREATE INDEX "purchase_orders_outlet_id_status_idx" ON "purchase_orders"("outlet_id", "status");

-- CreateIndex
CREATE INDEX "purchase_orders_vendor_id_idx" ON "purchase_orders"("vendor_id");

-- CreateIndex
CREATE INDEX "po_lines_po_id_idx" ON "po_lines"("po_id");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipt_notes_grn_number_key" ON "goods_receipt_notes"("grn_number");

-- CreateIndex
CREATE INDEX "goods_receipt_notes_outlet_id_received_at_idx" ON "goods_receipt_notes"("outlet_id", "received_at" DESC);

-- CreateIndex
CREATE INDEX "goods_receipt_notes_po_id_idx" ON "goods_receipt_notes"("po_id");

-- CreateIndex
CREATE INDEX "grn_lines_grn_id_idx" ON "grn_lines"("grn_id");

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_nation_id_fkey" FOREIGN KEY ("nation_id") REFERENCES "nations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "po_lines" ADD CONSTRAINT "po_lines_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "po_lines" ADD CONSTRAINT "po_lines_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES "purchase_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grn_lines" ADD CONSTRAINT "grn_lines_grn_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "goods_receipt_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grn_lines" ADD CONSTRAINT "grn_lines_po_line_id_fkey" FOREIGN KEY ("po_line_id") REFERENCES "po_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grn_lines" ADD CONSTRAINT "grn_lines_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
