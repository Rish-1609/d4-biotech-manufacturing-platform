/*
  Warnings:

  - You are about to drop the `sop_change_requests` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sop_versions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sops` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `sop_change_requests` DROP FOREIGN KEY `sop_change_requests_sop_id_fkey`;

-- DropForeignKey
ALTER TABLE `sop_versions` DROP FOREIGN KEY `sop_versions_sop_id_fkey`;

-- DropTable
DROP TABLE `sop_change_requests`;

-- DropTable
DROP TABLE `sop_versions`;

-- DropTable
DROP TABLE `sops`;

-- CreateTable
CREATE TABLE `qc_material_test_results` (
    `result_id` VARCHAR(191) NOT NULL,
    `assignment_id` VARCHAR(191) NOT NULL,
    `test_config_id` VARCHAR(191) NULL,
    `measured_value` DOUBLE NULL,
    `sample_value` VARCHAR(191) NULL,
    `remarks` TEXT NULL,
    `status` VARCHAR(191) NOT NULL,
    `tested_by` VARCHAR(191) NULL,
    `test_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`result_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `qc_material_test_results` ADD CONSTRAINT `qc_material_test_results_assignment_id_fkey` FOREIGN KEY (`assignment_id`) REFERENCES `qc_material_test_assignments`(`assignment_id`) ON DELETE CASCADE ON UPDATE CASCADE;
