-- CreateEnum
CREATE TYPE "PromotionType" AS ENUM ('happy_hour', 'combo', 'item_discount', 'percentage_off', 'fixed_off', 'bundle');

-- CreateEnum
CREATE TYPE "PromotionStatus" AS ENUM ('active', 'inactive', 'scheduled', 'expired');

-- CreateTable
CREATE TABLE "promotions" (
    "id" UUID NOT NULL,
    "outlet_id" UUID,
    "brand_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(500),
    "type" "PromotionType" NOT NULL,
    "status" "PromotionStatus" NOT NULL DEFAULT 'active',
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "discount_type" VARCHAR(20) NOT NULL,
    "discount_value" DECIMAL(10,2) NOT NULL,
    "menu_item_ids" TEXT[],
    "valid_from" DATE NOT NULL,
    "valid_until" DATE,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_targets" (
    "id" UUID NOT NULL,
    "outlet_id" UUID,
    "brand_id" UUID NOT NULL,
    "period" DATE NOT NULL,
    "target_revenue" DECIMAL(15,2) NOT NULL,
    "notes" VARCHAR(300),
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sales_targets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "promotions_brand_id_status_idx" ON "promotions"("brand_id", "status");

-- CreateIndex
CREATE INDEX "promotions_outlet_id_status_idx" ON "promotions"("outlet_id", "status");

-- CreateIndex
CREATE INDEX "sales_targets_brand_id_period_idx" ON "sales_targets"("brand_id", "period");

-- CreateIndex
CREATE INDEX "sales_targets_outlet_id_period_idx" ON "sales_targets"("outlet_id", "period");

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_targets" ADD CONSTRAINT "sales_targets_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_targets" ADD CONSTRAINT "sales_targets_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
