-- CreateTable
CREATE TABLE `sops` (
    `sop_id` VARCHAR(191) NOT NULL,
    `sop_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `description` TEXT NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `approved_by` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `document_url` VARCHAR(191) NULL,
    `document_name` VARCHAR(191) NULL,
    `document_size` INTEGER NULL,

    UNIQUE INDEX `sops_sop_number_key`(`sop_number`),
    PRIMARY KEY (`sop_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_versions` (
    `version_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `version_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `change_log` TEXT NULL,
    `document_url` VARCHAR(191) NULL,
    `document_name` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`version_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_change_requests` (
    `change_request_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `business_justification` TEXT NULL,
    `priority` VARCHAR(191) NOT NULL DEFAULT 'Medium',
    `request_type` VARCHAR(191) NOT NULL DEFAULT 'Update',
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `requested_by` VARCHAR(191) NOT NULL,
    `requested_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewed_by` VARCHAR(191) NULL,
    `reviewed_date` DATETIME(3) NULL,
    `review_comments` TEXT NULL,
    `new_document_url` VARCHAR(191) NULL,
    `new_document_name` VARCHAR(191) NULL,
    `new_document_size` INTEGER NULL,

    PRIMARY KEY (`change_request_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sop_versions` ADD CONSTRAINT `sop_versions_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sop_change_requests` ADD CONSTRAINT `sop_change_requests_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;
