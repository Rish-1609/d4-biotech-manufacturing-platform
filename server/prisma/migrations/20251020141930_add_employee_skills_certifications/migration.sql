/*
  Warnings:

  - You are about to drop the column `attachments` on the `productionorder` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `productionorder` table. All the data in the column will be lost.
  - You are about to drop the column `sample_size` on the `qc_materials` table. All the data in the column will be lost.
  - You are about to drop the column `sampled_by` on the `qc_materials` table. All the data in the column will be lost.
  - You are about to drop the column `sampling_date` on the `qc_materials` table. All the data in the column will be lost.
  - You are about to drop the column `sampling_location` on the `qc_materials` table. All the data in the column will be lost.
  - You are about to drop the column `sampling_method` on the `qc_materials` table. All the data in the column will be lost.
  - You are about to drop the `bompackingmaterial` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `changerequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `production_order_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sop_approvals` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sop_attachments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sop_comments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sop_versions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sops` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `quantity` to the `ProductionOrder` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sku_product` to the `ProductionOrder` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `bompackingmaterial` DROP FOREIGN KEY `BOMPackingMaterial_bom_id_fkey`;

-- DropForeignKey
ALTER TABLE `changerequest` DROP FOREIGN KEY `ChangeRequest_entity_id_fkey`;

-- DropForeignKey
ALTER TABLE `production_order_items` DROP FOREIGN KEY `production_order_items_order_id_fkey`;

-- DropForeignKey
ALTER TABLE `production_order_items` DROP FOREIGN KEY `production_order_items_sku_product_fkey`;

-- DropForeignKey
ALTER TABLE `sop_approvals` DROP FOREIGN KEY `sop_approvals_sop_id_fkey`;

-- DropForeignKey
ALTER TABLE `sop_attachments` DROP FOREIGN KEY `sop_attachments_sop_id_fkey`;

-- DropForeignKey
ALTER TABLE `sop_comments` DROP FOREIGN KEY `sop_comments_sop_id_fkey`;

-- DropForeignKey
ALTER TABLE `sop_versions` DROP FOREIGN KEY `sop_versions_sop_id_fkey`;

-- DropForeignKey
ALTER TABLE `sops` DROP FOREIGN KEY `sops_change_request_id_fkey`;

-- DropForeignKey
ALTER TABLE `sops` DROP FOREIGN KEY `sops_previous_version_id_fkey`;

-- DropIndex
DROP INDEX `ProductionOrder_order_number_key` ON `productionorder`;

-- AlterTable
ALTER TABLE `employee` ADD COLUMN `certifications` JSON NULL,
    ADD COLUMN `skills` JSON NULL,
    ADD COLUMN `termination_date` DATETIME(3) NULL,
    ADD COLUMN `termination_reason` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `productionorder` DROP COLUMN `attachments`,
    DROP COLUMN `notes`,
    ADD COLUMN `quantity` INTEGER NOT NULL,
    ADD COLUMN `sku_product` VARCHAR(191) NOT NULL,
    ALTER COLUMN `priority` DROP DEFAULT;

-- AlterTable
ALTER TABLE `qc_materials` DROP COLUMN `sample_size`,
    DROP COLUMN `sampled_by`,
    DROP COLUMN `sampling_date`,
    DROP COLUMN `sampling_location`,
    DROP COLUMN `sampling_method`;

-- DropTable
DROP TABLE `bompackingmaterial`;

-- DropTable
DROP TABLE `changerequest`;

-- DropTable
DROP TABLE `production_order_items`;

-- DropTable
DROP TABLE `sop_approvals`;

-- DropTable
DROP TABLE `sop_attachments`;

-- DropTable
DROP TABLE `sop_comments`;

-- DropTable
DROP TABLE `sop_versions`;

-- DropTable
DROP TABLE `sops`;

-- AddForeignKey
ALTER TABLE `ProductionOrder` ADD CONSTRAINT `ProductionOrder_sku_product_fkey` FOREIGN KEY (`sku_product`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
