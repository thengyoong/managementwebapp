-- CreateEnum
CREATE TYPE "printer_type" AS ENUM ('receipt', 'kitchen', 'bar', 'custom');

-- AlterTable
ALTER TABLE "menu_categories" ADD COLUMN     "printer_id" UUID;

-- CreateTable
CREATE TABLE "printers" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "ip_address" VARCHAR(45) NOT NULL,
    "port" INTEGER NOT NULL DEFAULT 9100,
    "type" "printer_type" NOT NULL DEFAULT 'kitchen',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "printers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "printers_outlet_id_idx" ON "printers"("outlet_id");

-- AddForeignKey
ALTER TABLE "printers" ADD CONSTRAINT "printers_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_categories" ADD CONSTRAINT "menu_categories_printer_id_fkey" FOREIGN KEY ("printer_id") REFERENCES "printers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
