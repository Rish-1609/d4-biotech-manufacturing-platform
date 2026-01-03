-- CreateTable
CREATE TABLE `journal_entry_details` (
    `entry_detail_id` VARCHAR(191) NOT NULL,
    `journal_entry_id` VARCHAR(191) NOT NULL,
    `account_id` VARCHAR(191) NOT NULL,
    `account_code` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `debit_amount` DOUBLE NOT NULL DEFAULT 0,
    `credit_amount` DOUBLE NOT NULL DEFAULT 0,
    `description` TEXT NULL,
    `line_number` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `journal_entry_details_journal_entry_id_idx`(`journal_entry_id`),
    INDEX `journal_entry_details_account_code_idx`(`account_code`),
    INDEX `journal_entry_details_account_id_idx`(`account_id`),
    PRIMARY KEY (`entry_detail_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trial_balances` (
    `trial_balance_id` VARCHAR(191) NOT NULL,
    `fiscal_period` VARCHAR(191) NOT NULL,
    `account_id` VARCHAR(191) NOT NULL,
    `account_code` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `account_type` VARCHAR(191) NOT NULL,
    `normal_balance` VARCHAR(191) NOT NULL,
    `debit_amount` DOUBLE NOT NULL DEFAULT 0,
    `credit_amount` DOUBLE NOT NULL DEFAULT 0,
    `balance` DOUBLE NOT NULL DEFAULT 0,
    `generated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `trial_balances_fiscal_period_idx`(`fiscal_period`),
    INDEX `trial_balances_account_code_idx`(`account_code`),
    UNIQUE INDEX `trial_balances_fiscal_period_account_id_key`(`fiscal_period`, `account_id`),
    PRIMARY KEY (`trial_balance_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `period_closes` (
    `period_close_id` VARCHAR(191) NOT NULL,
    `fiscal_period` VARCHAR(191) NOT NULL,
    `period_start_date` DATETIME(3) NOT NULL,
    `period_end_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `trial_balance_verified` BOOLEAN NOT NULL DEFAULT false,
    `closing_entries_posted` BOOLEAN NOT NULL DEFAULT false,
    `financial_statements_generated` BOOLEAN NOT NULL DEFAULT false,
    `notes` TEXT NULL,
    `closed_by` VARCHAR(191) NULL,
    `closed_at` DATETIME(3) NULL,
    `reopened_by` VARCHAR(191) NULL,
    `reopened_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `period_closes_fiscal_period_key`(`fiscal_period`),
    INDEX `period_closes_status_idx`(`status`),
    INDEX `period_closes_fiscal_period_idx`(`fiscal_period`),
    PRIMARY KEY (`period_close_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `journal_entry_details` ADD CONSTRAINT `journal_entry_details_journal_entry_id_fkey` FOREIGN KEY (`journal_entry_id`) REFERENCES `journal_entries`(`journal_entry_id`) ON DELETE CASCADE ON UPDATE CASCADE;
