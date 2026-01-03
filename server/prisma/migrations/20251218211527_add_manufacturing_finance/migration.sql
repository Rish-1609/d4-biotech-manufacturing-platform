/*
  Warnings:

  - You are about to drop the column `certifications` on the `employee` table. All the data in the column will be lost.
  - You are about to drop the column `skills` on the `employee` table. All the data in the column will be lost.
  - You are about to drop the column `termination_date` on the `employee` table. All the data in the column will be lost.
  - You are about to drop the column `termination_reason` on the `employee` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `employee` DROP COLUMN `certifications`,
    DROP COLUMN `skills`,
    DROP COLUMN `termination_date`,
    DROP COLUMN `termination_reason`;

-- AlterTable
ALTER TABLE `qa_tasks` ADD COLUMN `bmr_number` VARCHAR(191) NULL,
    ADD COLUMN `bpr_number` VARCHAR(191) NULL,
    ADD COLUMN `calendar_tags` TEXT NULL,
    ADD COLUMN `equipment_number` VARCHAR(191) NULL,
    ADD COLUMN `is_recurring` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `notes` TEXT NULL,
    ADD COLUMN `parent_task_id` VARCHAR(191) NULL,
    ADD COLUMN `po_number` VARCHAR(191) NULL,
    ADD COLUMN `recurrence_end_date` DATETIME(3) NULL,
    ADD COLUMN `recurrence_interval` INTEGER NULL DEFAULT 1,
    ADD COLUMN `recurrence_pattern` VARCHAR(191) NULL,
    ADD COLUMN `scheduled_date` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `production_batches` (
    `batch_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `product_code` VARCHAR(191) NOT NULL,
    `production_order_id` VARCHAR(191) NULL,
    `plant_location` VARCHAR(191) NOT NULL,
    `target_quantity` INTEGER NOT NULL,
    `current_quantity` INTEGER NOT NULL DEFAULT 0,
    `uom` VARCHAR(191) NOT NULL DEFAULT 'tablets',
    `progress_percentage` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'planned',
    `priority` VARCHAR(191) NOT NULL DEFAULT 'medium',
    `assigned_to` VARCHAR(191) NULL,
    `planned_start_date` DATETIME(3) NOT NULL,
    `planned_end_date` DATETIME(3) NOT NULL,
    `actual_start_date` DATETIME(3) NULL,
    `actual_end_date` DATETIME(3) NULL,
    `yield_percentage` DOUBLE NULL,
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `production_batches_batch_number_key`(`batch_number`),
    PRIMARY KEY (`batch_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_stages` (
    `stage_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `stage_number` INTEGER NOT NULL,
    `stage_name` VARCHAR(191) NOT NULL,
    `stage_type` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'not-started',
    `assigned_operator` VARCHAR(191) NULL,
    `operator_name` VARCHAR(191) NULL,
    `qc_status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `qc_checked_by` VARCHAR(191) NULL,
    `qc_checked_at` DATETIME(3) NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `duration_minutes` INTEGER NULL,
    `equipment_used` VARCHAR(191) NULL,
    `parameters` TEXT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `production_stages_batch_id_idx`(`batch_id`),
    PRIMARY KEY (`stage_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stage_execution_logs` (
    `log_id` VARCHAR(191) NOT NULL,
    `stage_id` VARCHAR(191) NOT NULL,
    `log_type` VARCHAR(191) NOT NULL,
    `severity` VARCHAR(191) NOT NULL DEFAULT 'info',
    `message` TEXT NOT NULL,
    `parameters` TEXT NULL,
    `logged_by` VARCHAR(191) NOT NULL,
    `logged_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stage_execution_logs_stage_id_idx`(`stage_id`),
    PRIMARY KEY (`log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_deviations` (
    `deviation_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `stage_name` VARCHAR(191) NULL,
    `deviation_type` VARCHAR(191) NOT NULL,
    `severity` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `root_cause` TEXT NULL,
    `corrective_action` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `reported_by` VARCHAR(191) NOT NULL,
    `reported_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolved_by` VARCHAR(191) NULL,
    `resolved_at` DATETIME(3) NULL,

    INDEX `production_deviations_batch_id_idx`(`batch_id`),
    PRIMARY KEY (`deviation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_job_cards` (
    `job_card_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `job_card_number` VARCHAR(191) NOT NULL,
    `stage_name` VARCHAR(191) NOT NULL,
    `operator_id` VARCHAR(191) NOT NULL,
    `operator_name` VARCHAR(191) NOT NULL,
    `shift` VARCHAR(191) NULL,
    `start_time` DATETIME(3) NOT NULL,
    `end_time` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'active',
    `yield_actual` DOUBLE NULL,
    `yield_target` DOUBLE NULL,
    `material_consumed` TEXT NULL,
    `observations` TEXT NULL,
    `signature` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `production_job_cards_job_card_number_key`(`job_card_number`),
    INDEX `production_job_cards_batch_id_idx`(`batch_id`),
    PRIMARY KEY (`job_card_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_releases` (
    `release_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `batch_size` INTEGER NOT NULL,
    `release_status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `qa_approved_by` VARCHAR(191) NULL,
    `qa_approved_at` DATETIME(3) NULL,
    `qc_approved_by` VARCHAR(191) NULL,
    `qc_approved_at` DATETIME(3) NULL,
    `released_by` VARCHAR(191) NULL,
    `released_at` DATETIME(3) NULL,
    `certificate_number` VARCHAR(191) NULL,
    `remarks` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `production_releases_batch_number_key`(`batch_number`),
    PRIMARY KEY (`release_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `chart_of_accounts` (
    `account_id` VARCHAR(191) NOT NULL,
    `account_code` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `account_type` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `normal_balance` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `chart_of_accounts_account_code_key`(`account_code`),
    INDEX `chart_of_accounts_account_type_idx`(`account_type`),
    INDEX `chart_of_accounts_account_code_idx`(`account_code`),
    PRIMARY KEY (`account_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cost_centers` (
    `cost_center_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `manager_name` VARCHAR(191) NULL,
    `budget_amount` DOUBLE NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cost_centers_code_key`(`code`),
    PRIMARY KEY (`cost_center_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `profit_centers` (
    `profit_center_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `manager_name` VARCHAR(191) NULL,
    `revenue_target` DOUBLE NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `profit_centers_code_key`(`code`),
    PRIMARY KEY (`profit_center_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tax_codes` (
    `tax_code_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `rate` DOUBLE NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tax_codes_code_key`(`code`),
    PRIMARY KEY (`tax_code_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_terms` (
    `payment_term_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `due_days` INTEGER NOT NULL,
    `discount_days` INTEGER NULL,
    `discount_percent` DOUBLE NULL DEFAULT 0,
    `description` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_terms_code_key`(`code`),
    PRIMARY KEY (`payment_term_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fiscal_calendars` (
    `fiscal_calendar_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `fiscal_year` VARCHAR(191) NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `fiscal_calendars_name_key`(`name`),
    PRIMARY KEY (`fiscal_calendar_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fiscal_periods` (
    `period_id` VARCHAR(191) NOT NULL,
    `fiscal_calendar_id` VARCHAR(191) NOT NULL,
    `period_number` INTEGER NOT NULL,
    `period_name` VARCHAR(191) NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `fiscal_periods_fiscal_calendar_id_idx`(`fiscal_calendar_id`),
    PRIMARY KEY (`period_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vendors` (
    `vendor_id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `tax_id` VARCHAR(191) NULL,
    `credit_limit` DOUBLE NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `vendors_code_key`(`code`),
    PRIMARY KEY (`vendor_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bom_costing` (
    `bom_cost_id` VARCHAR(191) NOT NULL,
    `bom_code` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT 'v1.0',
    `material_cost` DOUBLE NOT NULL,
    `labor_cost` DOUBLE NOT NULL,
    `overhead_cost` DOUBLE NOT NULL,
    `total_cost` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bom_costing_bom_code_key`(`bom_code`),
    PRIMARY KEY (`bom_cost_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_batch_costing` (
    `batch_cost_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `planned_qty` INTEGER NOT NULL,
    `actual_qty` INTEGER NOT NULL,
    `standard_cost` DOUBLE NOT NULL,
    `actual_cost` DOUBLE NOT NULL,
    `variance` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'planned',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `production_batch_costing_batch_number_key`(`batch_number`),
    PRIMARY KEY (`batch_cost_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `general_ledger` (
    `ledger_id` VARCHAR(191) NOT NULL,
    `journal_entry_id` VARCHAR(191) NULL,
    `account_code` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `debit_amount` DOUBLE NOT NULL DEFAULT 0,
    `credit_amount` DOUBLE NOT NULL DEFAULT 0,
    `reference` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `transaction_date` DATETIME(3) NOT NULL,
    `posting_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `general_ledger_account_code_idx`(`account_code`),
    INDEX `general_ledger_transaction_date_idx`(`transaction_date`),
    PRIMARY KEY (`ledger_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `journal_entries` (
    `journal_entry_id` VARCHAR(191) NOT NULL,
    `entry_number` VARCHAR(191) NOT NULL,
    `entry_date` DATETIME(3) NOT NULL,
    `period` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `total_debit` DOUBLE NOT NULL,
    `total_credit` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'draft',
    `created_by` VARCHAR(191) NULL,
    `posted_by` VARCHAR(191) NULL,
    `posted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `journal_entries_entry_number_key`(`entry_number`),
    PRIMARY KEY (`journal_entry_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `financial_statements` (
    `statement_id` VARCHAR(191) NOT NULL,
    `statement_type` VARCHAR(191) NOT NULL,
    `fiscal_period` VARCHAR(191) NOT NULL,
    `revenue` DOUBLE NOT NULL DEFAULT 0,
    `cogs` DOUBLE NOT NULL DEFAULT 0,
    `gross_profit` DOUBLE NOT NULL DEFAULT 0,
    `operating_expenses` DOUBLE NOT NULL DEFAULT 0,
    `operating_profit` DOUBLE NOT NULL DEFAULT 0,
    `net_profit` DOUBLE NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'draft',
    `generated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `financial_statements_statement_type_idx`(`statement_type`),
    INDEX `financial_statements_fiscal_period_idx`(`fiscal_period`),
    PRIMARY KEY (`statement_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expenses` (
    `expense_id` VARCHAR(191) NOT NULL,
    `expense_number` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `expense_date` DATETIME(3) NOT NULL,
    `payment_method` VARCHAR(191) NOT NULL,
    `vendor_name` VARCHAR(191) NULL,
    `vendor_id` VARCHAR(191) NULL,
    `receipt_number` VARCHAR(191) NULL,
    `attachment_url` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `approved_by` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `paid_at` DATETIME(3) NULL,
    `payment_reference` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `expenses_expense_number_key`(`expense_number`),
    INDEX `expenses_vendor_id_idx`(`vendor_id`),
    INDEX `expenses_expense_date_idx`(`expense_date`),
    INDEX `expenses_status_idx`(`status`),
    PRIMARY KEY (`expense_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cost_tracking` (
    `cost_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NULL,
    `order_id` VARCHAR(191) NULL,
    `cost_type` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `quantity` DOUBLE NULL,
    `unit` VARCHAR(191) NULL,
    `unit_cost` DOUBLE NULL,
    `description` VARCHAR(191) NULL,
    `document_reference` VARCHAR(191) NULL,
    `allocated_date` DATETIME(3) NOT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cost_tracking_batch_id_idx`(`batch_id`),
    INDEX `cost_tracking_order_id_idx`(`order_id`),
    INDEX `cost_tracking_cost_type_idx`(`cost_type`),
    INDEX `cost_tracking_allocated_date_idx`(`allocated_date`),
    PRIMARY KEY (`cost_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ledger` (
    `ledger_id` VARCHAR(191) NOT NULL,
    `reference_type` VARCHAR(191) NOT NULL,
    `reference_id` VARCHAR(191) NOT NULL,
    `account_code` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `debit_amount` DOUBLE NOT NULL DEFAULT 0,
    `credit_amount` DOUBLE NOT NULL DEFAULT 0,
    `description` VARCHAR(191) NULL,
    `transaction_date` DATETIME(3) NOT NULL,
    `narration` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `ledger_reference_type_reference_id_idx`(`reference_type`, `reference_id`),
    INDEX `ledger_account_code_idx`(`account_code`),
    INDEX `ledger_transaction_date_idx`(`transaction_date`),
    PRIMARY KEY (`ledger_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `budgets` (
    `budget_id` VARCHAR(191) NOT NULL,
    `budget_code` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `budget_amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `budgets_budget_code_key`(`budget_code`),
    INDEX `budgets_category_idx`(`category`),
    INDEX `budgets_status_idx`(`status`),
    PRIMARY KEY (`budget_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_invoices` (
    `sales_invoice_id` VARCHAR(191) NOT NULL,
    `invoice_number` VARCHAR(191) NOT NULL,
    `invoice_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `due_date` DATETIME(3) NOT NULL,
    `customer_id` VARCHAR(191) NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `customer_email` VARCHAR(191) NULL,
    `customer_phone` VARCHAR(191) NULL,
    `invoice_amount` DOUBLE NOT NULL,
    `tax_amount` DOUBLE NOT NULL DEFAULT 0,
    `discount_amount` DOUBLE NOT NULL DEFAULT 0,
    `total_amount` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `payment_status` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    `amount_paid` DOUBLE NOT NULL DEFAULT 0,
    `amount_due` DOUBLE NOT NULL,
    `description` TEXT NULL,
    `notes` TEXT NULL,
    `terms_and_conditions` TEXT NULL,
    `file_attachment` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `sent_date` DATETIME(3) NULL,
    `viewed_date` DATETIME(3) NULL,
    `paid_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sales_invoices_invoice_number_key`(`invoice_number`),
    INDEX `sales_invoices_customer_id_idx`(`customer_id`),
    INDEX `sales_invoices_status_idx`(`status`),
    INDEX `sales_invoices_payment_status_idx`(`payment_status`),
    INDEX `sales_invoices_due_date_idx`(`due_date`),
    INDEX `sales_invoices_invoice_date_idx`(`invoice_date`),
    PRIMARY KEY (`sales_invoice_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ar_payments` (
    `ar_payment_id` VARCHAR(191) NOT NULL,
    `sales_invoice_id` VARCHAR(191) NOT NULL,
    `payment_number` VARCHAR(191) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `payment_method` VARCHAR(191) NOT NULL,
    `payment_amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `reference_number` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'COMPLETED',
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ar_payments_payment_number_key`(`payment_number`),
    INDEX `ar_payments_sales_invoice_id_idx`(`sales_invoice_id`),
    INDEX `ar_payments_payment_date_idx`(`payment_date`),
    INDEX `ar_payments_status_idx`(`status`),
    PRIMARY KEY (`ar_payment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ar_aging_reports` (
    `ar_aging_id` VARCHAR(191) NOT NULL,
    `customer_id` VARCHAR(191) NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `current` DOUBLE NOT NULL DEFAULT 0,
    `thirty_to_sixty` DOUBLE NOT NULL DEFAULT 0,
    `sixty_to_ninety` DOUBLE NOT NULL DEFAULT 0,
    `over_ninety` DOUBLE NOT NULL DEFAULT 0,
    `total_outstanding` DOUBLE NOT NULL,
    `total_invoices` INTEGER NOT NULL,
    `report_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `ar_aging_reports_customer_id_idx`(`customer_id`),
    INDEX `ar_aging_reports_report_date_idx`(`report_date`),
    PRIMARY KEY (`ar_aging_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_bills` (
    `purchase_bill_id` VARCHAR(191) NOT NULL,
    `bill_number` VARCHAR(191) NOT NULL,
    `bill_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `due_date` DATETIME(3) NOT NULL,
    `vendor_id` VARCHAR(191) NULL,
    `vendor_name` VARCHAR(191) NOT NULL,
    `vendor_email` VARCHAR(191) NULL,
    `vendor_phone` VARCHAR(191) NULL,
    `bill_amount` DOUBLE NOT NULL,
    `tax_amount` DOUBLE NOT NULL DEFAULT 0,
    `discount_amount` DOUBLE NOT NULL DEFAULT 0,
    `total_amount` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `payment_status` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    `amount_paid` DOUBLE NOT NULL DEFAULT 0,
    `amount_due` DOUBLE NOT NULL,
    `purchase_order_number` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `notes` TEXT NULL,
    `file_attachment` VARCHAR(191) NULL,
    `approved_by` VARCHAR(191) NULL,
    `approved_date` DATETIME(3) NULL,
    `created_by` VARCHAR(191) NULL,
    `received_date` DATETIME(3) NULL,
    `paid_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `purchase_bills_bill_number_key`(`bill_number`),
    INDEX `purchase_bills_vendor_id_idx`(`vendor_id`),
    INDEX `purchase_bills_status_idx`(`status`),
    INDEX `purchase_bills_payment_status_idx`(`payment_status`),
    INDEX `purchase_bills_due_date_idx`(`due_date`),
    INDEX `purchase_bills_bill_date_idx`(`bill_date`),
    PRIMARY KEY (`purchase_bill_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ap_payments` (
    `ap_payment_id` VARCHAR(191) NOT NULL,
    `purchase_bill_id` VARCHAR(191) NOT NULL,
    `payment_number` VARCHAR(191) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `payment_method` VARCHAR(191) NOT NULL,
    `payment_amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `reference_number` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'COMPLETED',
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ap_payments_payment_number_key`(`payment_number`),
    INDEX `ap_payments_purchase_bill_id_idx`(`purchase_bill_id`),
    INDEX `ap_payments_payment_date_idx`(`payment_date`),
    INDEX `ap_payments_status_idx`(`status`),
    PRIMARY KEY (`ap_payment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ap_aging_reports` (
    `ap_aging_id` VARCHAR(191) NOT NULL,
    `vendor_id` VARCHAR(191) NULL,
    `vendor_name` VARCHAR(191) NOT NULL,
    `current` DOUBLE NOT NULL DEFAULT 0,
    `thirty_to_sixty` DOUBLE NOT NULL DEFAULT 0,
    `sixty_to_ninety` DOUBLE NOT NULL DEFAULT 0,
    `over_ninety` DOUBLE NOT NULL DEFAULT 0,
    `total_outstanding` DOUBLE NOT NULL,
    `total_bills` INTEGER NOT NULL,
    `report_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `ap_aging_reports_vendor_id_idx`(`vendor_id`),
    INDEX `ap_aging_reports_report_date_idx`(`report_date`),
    PRIMARY KEY (`ap_aging_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `document_attachments` (
    `attachment_id` VARCHAR(191) NOT NULL,
    `document_type` VARCHAR(191) NOT NULL,
    `document_id` VARCHAR(191) NOT NULL,
    `file_name` VARCHAR(191) NOT NULL,
    `file_size` INTEGER NOT NULL,
    `file_type` VARCHAR(191) NOT NULL,
    `file_path` VARCHAR(191) NOT NULL,
    `uploaded_by` VARCHAR(191) NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `document_attachments_document_type_document_id_idx`(`document_type`, `document_id`),
    INDEX `document_attachments_uploaded_at_idx`(`uploaded_at`),
    PRIMARY KEY (`attachment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `production_costs` (
    `production_cost_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `material_cost` DOUBLE NOT NULL DEFAULT 0,
    `material_qty` DOUBLE NOT NULL,
    `material_uom` VARCHAR(191) NOT NULL,
    `labor_hours` DOUBLE NOT NULL,
    `labor_cost_per_hour` DOUBLE NOT NULL,
    `total_labor_cost` DOUBLE NOT NULL,
    `manufacturing_overhead` DOUBLE NOT NULL,
    `allocation_method` VARCHAR(191) NOT NULL DEFAULT 'machine_hours',
    `total_production_cost` DOUBLE NOT NULL,
    `cost_per_unit` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'in-progress',
    `completion_percentage` INTEGER NOT NULL DEFAULT 0,
    `created_by` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `production_costs_batch_number_key`(`batch_number`),
    INDEX `production_costs_batch_number_idx`(`batch_number`),
    INDEX `production_costs_product_id_idx`(`product_id`),
    INDEX `production_costs_status_idx`(`status`),
    INDEX `production_costs_created_at_idx`(`created_at`),
    PRIMARY KEY (`production_cost_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_valuations` (
    `valuation_id` VARCHAR(191) NOT NULL,
    `item_code` VARCHAR(191) NOT NULL,
    `item_name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `quantity_on_hand` INTEGER NOT NULL,
    `unit_cost` DOUBLE NOT NULL,
    `total_value` DOUBLE NOT NULL,
    `valuation_method` VARCHAR(191) NOT NULL DEFAULT 'FIFO',
    `last_updated_by` VARCHAR(191) NULL,
    `updated_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `inventory_valuations_item_code_key`(`item_code`),
    INDEX `inventory_valuations_item_code_idx`(`item_code`),
    INDEX `inventory_valuations_category_idx`(`category`),
    INDEX `inventory_valuations_updated_at_idx`(`updated_at`),
    PRIMARY KEY (`valuation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cogs_entries` (
    `cogs_entry_id` VARCHAR(191) NOT NULL,
    `period` VARCHAR(191) NOT NULL,
    `direct_materials` DOUBLE NOT NULL,
    `direct_labor` DOUBLE NOT NULL,
    `manufacturing_overhead` DOUBLE NOT NULL,
    `total_cogs` DOUBLE NOT NULL,
    `units_produced` INTEGER NOT NULL,
    `units_sold` INTEGER NOT NULL,
    `cost_per_unit` DOUBLE NOT NULL,
    `materials_percent` DOUBLE NOT NULL DEFAULT 0,
    `labor_percent` DOUBLE NOT NULL DEFAULT 0,
    `overhead_percent` DOUBLE NOT NULL DEFAULT 0,
    `notes` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cogs_entries_period_key`(`period`),
    INDEX `cogs_entries_period_idx`(`period`),
    INDEX `cogs_entries_created_at_idx`(`created_at`),
    PRIMARY KEY (`cogs_entry_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cost_allocations` (
    `allocation_id` VARCHAR(191) NOT NULL,
    `cost_center_id` VARCHAR(191) NULL,
    `cost_center_name` VARCHAR(191) NOT NULL,
    `cost_type` VARCHAR(191) NOT NULL,
    `base_amount` DOUBLE NOT NULL,
    `allocation_method` VARCHAR(191) NOT NULL,
    `allocation_percentage` DOUBLE NOT NULL DEFAULT 0,
    `allocated_to` VARCHAR(191) NULL,
    `allocation_date` DATETIME(3) NOT NULL,
    `effective_from` DATETIME(3) NOT NULL,
    `effective_to` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'active',
    `created_by` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cost_allocations_cost_center_id_idx`(`cost_center_id`),
    INDEX `cost_allocations_status_idx`(`status`),
    INDEX `cost_allocations_allocation_date_idx`(`allocation_date`),
    PRIMARY KEY (`allocation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cost_variances` (
    `variance_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `variance_type` VARCHAR(191) NOT NULL,
    `standard_cost` DOUBLE NOT NULL,
    `actual_cost` DOUBLE NOT NULL,
    `variance_amount` DOUBLE NOT NULL,
    `variance_percentage` DOUBLE NOT NULL,
    `variance_status` VARCHAR(191) NOT NULL,
    `analysis` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cost_variances_batch_number_idx`(`batch_number`),
    INDEX `cost_variances_variance_type_idx`(`variance_type`),
    INDEX `cost_variances_variance_status_idx`(`variance_status`),
    INDEX `cost_variances_created_at_idx`(`created_at`),
    PRIMARY KEY (`variance_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `production_stages` ADD CONSTRAINT `production_stages_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `production_batches`(`batch_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stage_execution_logs` ADD CONSTRAINT `stage_execution_logs_stage_id_fkey` FOREIGN KEY (`stage_id`) REFERENCES `production_stages`(`stage_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_deviations` ADD CONSTRAINT `production_deviations_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `production_batches`(`batch_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `production_job_cards` ADD CONSTRAINT `production_job_cards_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `production_batches`(`batch_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fiscal_periods` ADD CONSTRAINT `fiscal_periods_fiscal_calendar_id_fkey` FOREIGN KEY (`fiscal_calendar_id`) REFERENCES `fiscal_calendars`(`fiscal_calendar_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ar_payments` ADD CONSTRAINT `ar_payments_sales_invoice_id_fkey` FOREIGN KEY (`sales_invoice_id`) REFERENCES `sales_invoices`(`sales_invoice_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ap_payments` ADD CONSTRAINT `ap_payments_purchase_bill_id_fkey` FOREIGN KEY (`purchase_bill_id`) REFERENCES `purchase_bills`(`purchase_bill_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER TABLE `_campaigntosocialmediaaccount` RENAME INDEX `_CampaignToSocialMediaAccount_AB_unique` TO `_campaigntosocialmediaaccount_AB_unique`;

-- RenameIndex
ALTER TABLE `_campaigntosocialmediaaccount` RENAME INDEX `_CampaignToSocialMediaAccount_B_index` TO `_campaigntosocialmediaaccount_B_index`;

-- RenameIndex
ALTER TABLE `_qcchecklisttoqcinstruction` RENAME INDEX `_QCChecklistToQCInstruction_AB_unique` TO `_qcchecklisttoqcinstruction_AB_unique`;

-- RenameIndex
ALTER TABLE `_qcchecklisttoqcinstruction` RENAME INDEX `_QCChecklistToQCInstruction_B_index` TO `_qcchecklisttoqcinstruction_B_index`;
