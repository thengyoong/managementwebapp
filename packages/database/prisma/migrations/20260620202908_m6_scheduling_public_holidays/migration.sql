-- CreateTable
CREATE TABLE "public_holidays" (
    "id" UUID NOT NULL,
    "nation_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "is_national" BOOLEAN NOT NULL DEFAULT true,
    "state_code" VARCHAR(10),

    CONSTRAINT "public_holidays_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "public_holidays_nation_id_date_idx" ON "public_holidays"("nation_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "public_holidays_nation_id_date_state_code_key" ON "public_holidays"("nation_id", "date", "state_code");

-- AddForeignKey
ALTER TABLE "public_holidays" ADD CONSTRAINT "public_holidays_nation_id_fkey" FOREIGN KEY ("nation_id") REFERENCES "nations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
