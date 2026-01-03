/*
  Warnings:

  - You are about to drop the column `job_ids` on the `productionorder` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `productionorder` table. All the data in the column will be lost.
  - You are about to drop the column `sku_product` on the `productionorder` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `productionorder` DROP FOREIGN KEY `ProductionOrder_sku_product_fkey`;

-- AlterTable
ALTER TABLE `productionorder` DROP COLUMN `job_ids`,
    DROP COLUMN `quantity`,
    DROP COLUMN `sku_product`;

-- CreateTable
CREATE TABLE `production_order_items` (
    `item_id` VARCHAR(191) NOT NULL,
    `order_id` VARCHAR(191) NOT NULL,
    `sku_product` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `job_ids` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `production_order_items` ADD CONSTRAINT `production_order_items_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `ProductionOrder`(`order_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_order_items` ADD CONSTRAINT `production_order_items_sku_product_fkey` FOREIGN KEY (`sku_product`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
