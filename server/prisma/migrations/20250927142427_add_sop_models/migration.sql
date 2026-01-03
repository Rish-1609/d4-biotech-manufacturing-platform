-- DropIndex
DROP INDEX `ChangeRequest_entity_id_fkey` ON `changerequest`;

-- AlterTable
ALTER TABLE `qc_materials` ADD COLUMN `sample_size` VARCHAR(191) NULL,
    ADD COLUMN `sampled_by` VARCHAR(191) NULL,
    ADD COLUMN `sampling_date` DATETIME(3) NULL,
    ADD COLUMN `sampling_location` VARCHAR(191) NULL,
    ADD COLUMN `sampling_method` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `sops` (
    `sop_id` VARCHAR(191) NOT NULL,
    `sop_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `content` LONGTEXT NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `effective_date` DATETIME(3) NULL,
    `expiry_date` DATETIME(3) NULL,
    `review_frequency` INTEGER NULL,
    `next_review_date` DATETIME(3) NULL,
    `change_request_id` VARCHAR(191) NULL,
    `previous_version_id` VARCHAR(191) NULL,
    `change_reason` TEXT NULL,
    `department` VARCHAR(191) NULL,
    `process_area` VARCHAR(191) NULL,
    `criticality_level` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `regulatory_impact` BOOLEAN NOT NULL DEFAULT false,
    `gmp_requirement` BOOLEAN NOT NULL DEFAULT true,
    `requires_approval` BOOLEAN NOT NULL DEFAULT true,
    `approval_status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `approved_by` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `updated_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sops_sop_number_key`(`sop_number`),
    PRIMARY KEY (`sop_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_attachments` (
    `attachment_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `file_name` VARCHAR(191) NOT NULL,
    `file_path` VARCHAR(191) NOT NULL,
    `file_size` INTEGER NULL,
    `file_type` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `uploaded_by` VARCHAR(191) NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`attachment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_versions` (
    `version_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `version_number` VARCHAR(191) NOT NULL,
    `content` LONGTEXT NULL,
    `change_summary` TEXT NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`version_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_comments` (
    `comment_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `comment_text` TEXT NOT NULL,
    `comment_type` VARCHAR(191) NOT NULL DEFAULT 'GENERAL',
    `section_reference` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`comment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sop_approvals` (
    `approval_id` VARCHAR(191) NOT NULL,
    `sop_id` VARCHAR(191) NOT NULL,
    `approver_name` VARCHAR(191) NOT NULL,
    `approver_role` VARCHAR(191) NOT NULL,
    `approval_level` INTEGER NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `comments` TEXT NULL,
    `approved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`approval_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ChangeRequest` ADD CONSTRAINT `ChangeRequest_entity_id_fkey` FOREIGN KEY (`entity_id`) REFERENCES `ProductionOrder`(`order_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sops` ADD CONSTRAINT `sops_change_request_id_fkey` FOREIGN KEY (`change_request_id`) REFERENCES `ChangeRequest`(`change_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sops` ADD CONSTRAINT `sops_previous_version_id_fkey` FOREIGN KEY (`previous_version_id`) REFERENCES `sops`(`sop_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sop_attachments` ADD CONSTRAINT `sop_attachments_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sop_versions` ADD CONSTRAINT `sop_versions_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sop_comments` ADD CONSTRAINT `sop_comments_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sop_approvals` ADD CONSTRAINT `sop_approvals_sop_id_fkey` FOREIGN KEY (`sop_id`) REFERENCES `sops`(`sop_id`) ON DELETE CASCADE ON UPDATE CASCADE;
