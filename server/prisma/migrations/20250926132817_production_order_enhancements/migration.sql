/*
  Warnings:

  - A unique constraint covering the columns `[order_number]` on the table `ProductionOrder` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `productionorder` ADD COLUMN `attachments` TEXT NULL,
    ADD COLUMN `job_ids` TEXT NULL,
    ADD COLUMN `notes` VARCHAR(191) NULL,
    MODIFY `priority` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM';

-- CreateTable
CREATE TABLE `ChangeRequest` (
    `change_id` VARCHAR(191) NOT NULL,
    `request_type` VARCHAR(191) NOT NULL,
    `entity_type` VARCHAR(191) NOT NULL,
    `entity_id` VARCHAR(191) NULL,
    `requested_changes` TEXT NOT NULL,
    `current_values` TEXT NULL,
    `justification` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `requested_by` VARCHAR(191) NOT NULL,
    `reviewed_by` VARCHAR(191) NULL,
    `priority` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewed_at` DATETIME(3) NULL,

    PRIMARY KEY (`change_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `ProductionOrder_order_number_key` ON `ProductionOrder`(`order_number`);

-- AddForeignKey
ALTER TABLE `ChangeRequest` ADD CONSTRAINT `ChangeRequest_entity_id_fkey` FOREIGN KEY (`entity_id`) REFERENCES `ProductionOrder`(`order_id`) ON DELETE SET NULL ON UPDATE CASCADE;
