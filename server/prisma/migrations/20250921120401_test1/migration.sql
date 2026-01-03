-- CreateTable
CREATE TABLE `Customer` (
    `customer_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `industry` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `rating` DOUBLE NULL,
    `credit_score` INTEGER NULL,
    `credit_limit` DOUBLE NULL,
    `payment_terms` VARCHAR(191) NULL,
    `payment_method` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `website` VARCHAR(191) NULL,
    `primary_contact` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `state` VARCHAR(191) NULL,
    `pincode` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `gst_number` VARCHAR(191) NULL,
    `pan_number` VARCHAR(191) NULL,
    `registration_number` VARCHAR(191) NULL,
    `bank_name` VARCHAR(191) NULL,
    `account_number` VARCHAR(191) NULL,
    `ifsc_code` VARCHAR(191) NULL,
    `acquisition_source` VARCHAR(191) NULL,
    `assigned_sales_rep` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `total_orders` INTEGER NOT NULL DEFAULT 0,
    `lifetime_value` DOUBLE NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`customer_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CustomerPOC` (
    `id` VARCHAR(191) NOT NULL,
    `customer_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `designation` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CustomerDocument` (
    `id` VARCHAR(191) NOT NULL,
    `customer_id` VARCHAR(191) NOT NULL,
    `doc_type` VARCHAR(191) NOT NULL,
    `file_name` VARCHAR(191) NULL,
    `file_url` VARCHAR(191) NULL,
    `mime_type` VARCHAR(191) NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'guest',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `display_name` VARCHAR(191) NULL,
    `first_name` VARCHAR(191) NULL,
    `last_name` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `alt_phone` VARCHAR(191) NULL,
    `dob` DATETIME(3) NULL,
    `gender` VARCHAR(191) NULL,
    `avatar_url` VARCHAR(191) NULL,
    `job_title` VARCHAR(191) NULL,
    `department` VARCHAR(191) NULL,
    `employee_id` VARCHAR(191) NULL,
    `manager_name` VARCHAR(191) NULL,
    `office_location` VARCHAR(191) NULL,
    `work_type` VARCHAR(191) NULL,
    `start_date` DATETIME(3) NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `state` VARCHAR(191) NULL,
    `postal_code` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `emergency_contact_name` VARCHAR(191) NULL,
    `emergency_contact_phone` VARCHAR(191) NULL,
    `language` VARCHAR(191) NULL DEFAULT 'English',
    `timezone` VARCHAR(191) NULL DEFAULT 'UTC',
    `theme` VARCHAR(191) NULL DEFAULT 'Light',
    `date_format` VARCHAR(191) NULL DEFAULT 'MM/DD/YYYY',
    `time_format` VARCHAR(191) NULL DEFAULT '12 Hour',
    `notif_email` BOOLEAN NULL DEFAULT true,
    `notif_sms` BOOLEAN NULL DEFAULT false,
    `notif_push` BOOLEAN NULL DEFAULT true,
    `notif_marketing` BOOLEAN NULL DEFAULT false,
    `work_start` VARCHAR(191) NULL DEFAULT '09:00 AM',
    `work_end` VARCHAR(191) NULL DEFAULT '05:00 PM',
    `work_days` VARCHAR(191) NULL DEFAULT 'Monday,Tuesday,Wednesday,Thursday,Friday',
    `two_factor_enabled` BOOLEAN NOT NULL DEFAULT false,
    `account_status` VARCHAR(191) NOT NULL DEFAULT 'Active',

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Supplier` (
    `supplier_id` VARCHAR(191) NOT NULL,
    `supplier_name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `rating` DOUBLE NOT NULL,
    `on_time_delivery` INTEGER NOT NULL,
    `quality_score` INTEGER NOT NULL,
    `total_orders` INTEGER NOT NULL,
    `total_value` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `contact_person` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `gst_certificate` LONGBLOB NULL,
    `iso_certificate` LONGBLOB NULL,
    `lead_time` DOUBLE NULL,
    `certifications` VARCHAR(191) NULL,

    PRIMARY KEY (`supplier_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupplierPOC` (
    `id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `designation` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupplierRawMaterial` (
    `id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RawMaterial` (
    `raw_material_id` VARCHAR(191) NOT NULL,
    `item_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `uom` VARCHAR(191) NOT NULL,
    `moq` INTEGER NOT NULL,
    `specification` VARCHAR(191) NULL,
    `image` VARCHAR(191) NULL,

    UNIQUE INDEX `RawMaterial_item_id_key`(`item_id`),
    PRIMARY KEY (`raw_material_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Warehouse` (
    `location_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `latitude` DOUBLE NULL,
    `longitude` DOUBLE NULL,

    PRIMARY KEY (`location_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Stock` (
    `stock_id` VARCHAR(191) NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,
    `location_id` VARCHAR(191) NOT NULL,
    `batch_no` VARCHAR(191) NOT NULL,
    `live_stock` INTEGER NOT NULL,
    `uom` VARCHAR(191) NOT NULL,
    `expiry` DATETIME(3) NULL,
    `minimum_level` INTEGER NOT NULL,
    `maximum_level` INTEGER NOT NULL,
    `image` VARCHAR(191) NULL,
    `rate` DOUBLE NOT NULL,
    `moq` INTEGER NOT NULL,
    `specification` VARCHAR(191) NULL,
    `lead_time` DOUBLE NULL,

    PRIMARY KEY (`stock_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockMovement` (
    `movement_id` VARCHAR(191) NOT NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `date_of_movement` DATETIME(3) NOT NULL,
    `month` INTEGER NOT NULL,
    `year` INTEGER NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `live_stock` INTEGER NOT NULL,
    `punch_in_out` VARCHAR(191) NOT NULL,
    `location_id` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(191) NULL,
    `user` VARCHAR(191) NULL,
    `from` VARCHAR(191) NULL,
    `to` VARCHAR(191) NULL,
    `image` VARCHAR(191) NULL,
    `time` VARCHAR(191) NULL,
    `quality_issue` VARCHAR(191) NULL,

    PRIMARY KEY (`movement_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `userEmail` VARCHAR(191) NULL,
    `read` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RFQ` (
    `rfq_id` VARCHAR(191) NOT NULL,
    `rfq_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `rfq_date` DATETIME(3) NOT NULL,
    `job_number` VARCHAR(191) NOT NULL,
    `rfq_attachment` VARCHAR(191) NULL,
    `rfq_submission_deadline` DATETIME(3) NOT NULL,
    `reminder_frequency` VARCHAR(191) NULL,
    `expected_delivery_date` DATETIME(3) NOT NULL,
    `delivery_address` VARCHAR(191) NULL,
    `delivery_state` VARCHAR(191) NULL,
    `delivery_country` VARCHAR(191) NULL,
    `delivery_pincode` VARCHAR(191) NULL,
    `rfq_remark` VARCHAR(191) NULL,
    `rfq_contact_name` VARCHAR(191) NULL,
    `rfq_contact_no` VARCHAR(191) NULL,

    UNIQUE INDEX `RFQ_rfq_number_key`(`rfq_number`),
    PRIMARY KEY (`rfq_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RFQSupplierInvite` (
    `id` VARCHAR(191) NOT NULL,
    `rfq_id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `invitedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RFQResponse` (
    `id` VARCHAR(191) NOT NULL,
    `rfq_id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,
    `response` TEXT NULL,
    `respondedAt` DATETIME(3) NULL,

    UNIQUE INDEX `RFQResponse_rfq_id_raw_material_id_supplier_id_key`(`rfq_id`, `raw_material_id`, `supplier_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RFQDetail` (
    `id` VARCHAR(191) NOT NULL,
    `rfq_id` VARCHAR(191) NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NULL,
    `supplier_person_id` VARCHAR(191) NULL,
    `raw_material_name` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `price` DOUBLE NOT NULL,
    `image` VARCHAR(191) NULL,
    `buyer_note` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RFQApproval` (
    `id` VARCHAR(191) NOT NULL,
    `rfq_id` VARCHAR(191) NOT NULL,
    `approval` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PurchaseOrder` (
    `po_id` VARCHAR(191) NOT NULL,
    `po_number` VARCHAR(191) NOT NULL,
    `rfq_id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `supplier_person_id` VARCHAR(191) NULL,
    `items` TEXT NULL,
    `total_amount` DOUBLE NOT NULL,
    `delivery_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `raw_material_id` VARCHAR(191) NULL,

    UNIQUE INDEX `PurchaseOrder_po_number_key`(`po_number`),
    PRIMARY KEY (`po_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Invoice` (
    `invoice_id` VARCHAR(191) NOT NULL,
    `invoice_number` VARCHAR(191) NOT NULL,
    `po_id` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `gst_amount` DOUBLE NOT NULL DEFAULT 0,
    `total_amount` DOUBLE NOT NULL,
    `invoice_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `payment_status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `file_attachment` LONGBLOB NULL,
    `due_date` DATETIME(3) NULL,
    `approved_by` VARCHAR(191) NULL,
    `approved_at` DATETIME(3) NULL,
    `paid_at` DATETIME(3) NULL,
    `payment_reference` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `customer_id` VARCHAR(191) NULL,

    UNIQUE INDEX `Invoice_invoice_number_key`(`invoice_number`),
    PRIMARY KEY (`invoice_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FinishedGood` (
    `finished_good_id` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_by` VARCHAR(191) NOT NULL,
    `approved_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`finished_good_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BOM` (
    `bom_id` VARCHAR(191) NOT NULL,
    `finished_good_id` VARCHAR(191) NOT NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` VARCHAR(191) NOT NULL DEFAULT 'Active',
    `created_by` VARCHAR(191) NOT NULL,
    `approved_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`bom_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BOMItem` (
    `bom_item_id` VARCHAR(191) NOT NULL,
    `bom_id` VARCHAR(191) NOT NULL,
    `raw_material_id` VARCHAR(191) NOT NULL,
    `raw_material_description` VARCHAR(191) NULL,
    `quantity` DOUBLE NOT NULL,
    `uom` VARCHAR(191) NOT NULL,
    `unit_cost` DOUBLE NULL,
    `scrap_percent` DOUBLE NULL DEFAULT 0,

    PRIMARY KEY (`bom_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BOMSubAssembly` (
    `bom_subassembly_id` VARCHAR(191) NOT NULL,
    `bom_id` VARCHAR(191) NOT NULL,
    `sub_bom_id` VARCHAR(191) NOT NULL,
    `quantity_required` DOUBLE NOT NULL,

    PRIMARY KEY (`bom_subassembly_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductionOrder` (
    `order_id` VARCHAR(191) NOT NULL,
    `order_number` VARCHAR(191) NOT NULL,
    `sku_product` VARCHAR(191) NOT NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `customer_id` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `due_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PLANNED',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `created_by` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`order_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Job` (
    `job_id` VARCHAR(191) NOT NULL,
    `job_number` VARCHAR(191) NOT NULL,
    `production_order_id` VARCHAR(191) NOT NULL,
    `finished_good_id` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SCHEDULED',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Job_job_number_key`(`job_number`),
    PRIMARY KEY (`job_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Equipment` (
    `equipment_id` VARCHAR(191) NOT NULL,
    `equipment_name` VARCHAR(191) NOT NULL,
    `equipment_code` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'AVAILABLE',
    `manufacturer` VARCHAR(191) NULL,
    `model` VARCHAR(191) NULL,
    `location_id` VARCHAR(191) NULL,
    `department` VARCHAR(191) NULL,
    `capacity_per_hour` DOUBLE NULL,
    `operating_cost_per_hour` DOUBLE NULL,
    `power_consumption_kw` DOUBLE NULL,
    `installation_date` DATETIME(3) NULL,
    `warranty_expiry_date` DATETIME(3) NULL,
    `efficiency` DOUBLE NULL,
    `image` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Equipment_equipment_code_key`(`equipment_code`),
    PRIMARY KEY (`equipment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EquipmentMaintenance` (
    `maintenance_id` VARCHAR(191) NOT NULL,
    `equipment_id` VARCHAR(191) NOT NULL,
    `maintenance_type` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NULL,
    `priority` VARCHAR(191) NOT NULL,
    `scheduled_date` DATETIME(3) NOT NULL,
    `assigned_to` VARCHAR(191) NULL,
    `description` VARCHAR(191) NOT NULL,
    `parts_cost` DOUBLE NULL DEFAULT 0,
    `labor_cost` DOUBLE NULL DEFAULT 0,
    `external_service_cost` DOUBLE NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SCHEDULED',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`maintenance_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductionSchedule` (
    `schedule_id` VARCHAR(191) NOT NULL,
    `equipment_id` VARCHAR(191) NOT NULL,
    `job_id` VARCHAR(191) NOT NULL,
    `finished_good_id` VARCHAR(191) NOT NULL,
    `balanced_qty_to_process` INTEGER NOT NULL,
    `production_planned_qty` INTEGER NOT NULL,
    `scheduled_date` DATETIME(3) NOT NULL,
    `time_from` VARCHAR(191) NOT NULL,
    `time_to` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SCHEDULED',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `equipment_ids` VARCHAR(191) NULL,
    `operators` VARCHAR(191) NULL,

    PRIMARY KEY (`schedule_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Lead` (
    `lead_id` VARCHAR(191) NOT NULL,
    `company_name` VARCHAR(191) NOT NULL,
    `contact_person` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `title` VARCHAR(191) NULL,
    `industry` VARCHAR(191) NULL,
    `company_size` VARCHAR(191) NULL,
    `lead_source` VARCHAR(191) NULL,
    `interest_level` VARCHAR(191) NULL,
    `expected_budget_min` DOUBLE NULL DEFAULT 0,
    `expected_budget_max` DOUBLE NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'NEW',
    `score` INTEGER NOT NULL DEFAULT 0,
    `interest_timeline` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `assigned_to` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`lead_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LeadProduct` (
    `id` VARCHAR(191) NOT NULL,
    `lead_id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `product_type` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unit_price` DOUBLE NOT NULL DEFAULT 0,
    `discount_percent` DOUBLE NOT NULL DEFAULT 0,
    `total_amount` DOUBLE NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LeadActivity` (
    `id` VARCHAR(191) NOT NULL,
    `lead_id` VARCHAR(191) NOT NULL,
    `activity_type` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `contact_method` VARCHAR(191) NULL,
    `activity_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Opportunity` (
    `opportunity_id` VARCHAR(191) NOT NULL,
    `lead_id` VARCHAR(191) NULL,
    `company_name` VARCHAR(191) NOT NULL,
    `contact_person` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `title` VARCHAR(191) NULL,
    `industry` VARCHAR(191) NULL,
    `company_size` VARCHAR(191) NULL,
    `lead_source` VARCHAR(191) NULL,
    `interest_level` VARCHAR(191) NULL,
    `expected_budget_min` DOUBLE NULL DEFAULT 0,
    `expected_budget_max` DOUBLE NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PROSPECTING',
    `probability` INTEGER NOT NULL DEFAULT 0,
    `expected_close_date` DATETIME(3) NULL,
    `actual_close_date` DATETIME(3) NULL,
    `deal_value` DOUBLE NOT NULL DEFAULT 0,
    `notes` VARCHAR(191) NULL,
    `assigned_to` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`opportunity_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpportunityProduct` (
    `id` VARCHAR(191) NOT NULL,
    `opportunity_id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `product_type` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unit_price` DOUBLE NOT NULL DEFAULT 0,
    `discount_percent` DOUBLE NOT NULL DEFAULT 0,
    `total_amount` DOUBLE NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpportunityActivity` (
    `id` VARCHAR(191) NOT NULL,
    `opportunity_id` VARCHAR(191) NOT NULL,
    `activity_type` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `contact_method` VARCHAR(191) NULL,
    `activity_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NumberSequence` (
    `key` VARCHAR(191) NOT NULL,
    `current` INTEGER NOT NULL DEFAULT 0,
    `prefix` VARCHAR(191) NULL,
    `padLength` INTEGER NULL,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QCInstruction` (
    `instruction_id` VARCHAR(191) NOT NULL,
    `sku_code` VARCHAR(191) NOT NULL,
    `sku_name` VARCHAR(191) NOT NULL,
    `instruction_title` VARCHAR(191) NOT NULL,
    `instruction_type` VARCHAR(191) NOT NULL,
    `instruction_description` VARCHAR(191) NULL,
    `acceptance_criteria` VARCHAR(191) NULL,
    `required_tools` VARCHAR(191) NULL,
    `sample_size` VARCHAR(191) NULL,
    `inspection_frequency` VARCHAR(191) NOT NULL,
    `reference_standards` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`instruction_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QCChecklist` (
    `checklist_id` VARCHAR(191) NOT NULL,
    `sku_code` VARCHAR(191) NOT NULL,
    `checklist_name` VARCHAR(191) NOT NULL,
    `checklist_type` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `estimated_time` INTEGER NOT NULL,
    `checklist_description` VARCHAR(191) NULL,
    `applicable_stages` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`checklist_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QCBatch` (
    `batch_id` VARCHAR(191) NOT NULL,
    `batch_number` VARCHAR(191) NOT NULL,
    `production_order_id` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `batch_size` INTEGER NOT NULL,
    `manufacturing_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `qa_manager` VARCHAR(191) NULL,
    `overall_progress` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'UNDER_TESTING',
    `certificate_status` VARCHAR(191) NOT NULL DEFAULT 'Pending',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `checklist_id` VARCHAR(191) NULL,

    UNIQUE INDEX `QCBatch_batch_number_key`(`batch_number`),
    PRIMARY KEY (`batch_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QCWorkflowStep` (
    `step_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `step_name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `assigned_to` VARCHAR(191) NULL,
    `assigned_team` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `findings` TEXT NULL,
    `evidence` VARCHAR(191) NULL,
    `estimated_hours` INTEGER NOT NULL DEFAULT 1,
    `due_date` DATETIME(3) NULL,
    `required_actions` TEXT NULL,
    `order_index` INTEGER NOT NULL DEFAULT 0,
    `is_custom` BOOLEAN NOT NULL DEFAULT false,
    `approval_required` BOOLEAN NOT NULL DEFAULT false,
    `reviewed_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`step_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `QCResult` (
    `result_id` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `instruction_id` VARCHAR(191) NULL,
    `overall_result` VARCHAR(191) NOT NULL,
    `inspector` VARCHAR(191) NOT NULL,
    `tested_quantity` INTEGER NOT NULL,
    `passed_quantity` INTEGER NOT NULL,
    `test_results_details` VARCHAR(191) NULL,
    `defects_found` VARCHAR(191) NULL,
    `corrective_actions` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`result_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LogisticsProvider` (
    `provider_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `rating` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `price_per_trip` DOUBLE NOT NULL,
    `contact_email` VARCHAR(191) NULL,
    `contact_phone` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`provider_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `payment_id` VARCHAR(191) NOT NULL,
    `invoice_id` VARCHAR(191) NOT NULL,
    `po_id` VARCHAR(191) NULL,
    `supplier_id` VARCHAR(191) NULL,
    `method` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NULL,
    `amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` VARCHAR(191) NOT NULL DEFAULT 'CREATED',
    `reference` VARCHAR(191) NULL,
    `metadata` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`payment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SalesInvoice` (
    `sales_invoice_id` VARCHAR(191) NOT NULL,
    `invoice_number` VARCHAR(191) NOT NULL,
    `shipment_id` VARCHAR(191) NOT NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `customer_id` VARCHAR(191) NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `sku_code` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unit_price` DOUBLE NOT NULL,
    `total_amount` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING_EMAIL',
    `invoice_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `due_date` DATETIME(3) NULL,

    UNIQUE INDEX `SalesInvoice_invoice_number_key`(`invoice_number`),
    UNIQUE INDEX `SalesInvoice_shipment_id_key`(`shipment_id`),
    PRIMARY KEY (`sales_invoice_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Shipment` (
    `shipment_id` VARCHAR(191) NOT NULL,
    `shipment_number` VARCHAR(191) NOT NULL,
    `batch_id` VARCHAR(191) NOT NULL,
    `provider_id` VARCHAR(191) NOT NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `sku_code` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `weight` DOUBLE NULL,
    `size` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL,
    `current_location` VARCHAR(191) NULL,
    `dispatched_at` DATETIME(3) NOT NULL,
    `delivered_at` DATETIME(3) NULL,
    `ready_date` DATETIME(3) NOT NULL,
    `estimated_delivery` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Shipment_shipment_number_key`(`shipment_number`),
    PRIMARY KEY (`shipment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ShipmentTracking` (
    `tracking_id` VARCHAR(191) NOT NULL,
    `shipment_id` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `location` VARCHAR(191) NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`tracking_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Return` (
    `return_id` VARCHAR(191) NOT NULL,
    `return_number` VARCHAR(191) NOT NULL,
    `shipment_id` VARCHAR(191) NOT NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `product_name` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `customer_notes` VARCHAR(191) NULL,
    `refund_amount` DOUBLE NOT NULL,
    `replacement_needed` BOOLEAN NOT NULL DEFAULT false,
    `status` VARCHAR(191) NOT NULL,
    `return_date` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Return_return_number_key`(`return_number`),
    PRIMARY KEY (`return_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Route` (
    `route_id` VARCHAR(191) NOT NULL,
    `shipment_id` VARCHAR(191) NOT NULL,
    `route_name` VARCHAR(191) NOT NULL,
    `stops` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`route_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ShipmentChecklist` (
    `checklist_id` VARCHAR(191) NOT NULL,
    `shipment_id` VARCHAR(191) NOT NULL,
    `quality_check_complete` BOOLEAN NOT NULL DEFAULT false,
    `packaging_complete` BOOLEAN NOT NULL DEFAULT false,
    `documentation_ready` BOOLEAN NOT NULL DEFAULT false,
    `payment_received` BOOLEAN NOT NULL DEFAULT false,
    `customer_approval` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ShipmentChecklist_shipment_id_key`(`shipment_id`),
    PRIMARY KEY (`checklist_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PayrollGrade` (
    `grade_id` VARCHAR(191) NOT NULL,
    `grade_name` VARCHAR(191) NOT NULL,
    `grade_level` INTEGER NOT NULL,
    `min_salary` DOUBLE NOT NULL,
    `max_salary` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `description` VARCHAR(191) NULL,
    `benefits` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PayrollGrade_grade_name_key`(`grade_name`),
    PRIMARY KEY (`grade_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PayrollRecord` (
    `payroll_id` VARCHAR(191) NOT NULL,
    `employee_id` VARCHAR(191) NOT NULL,
    `pay_period` VARCHAR(191) NOT NULL,
    `pay_date` DATETIME(3) NOT NULL,
    `basic_salary` DOUBLE NOT NULL,
    `allowances` DOUBLE NOT NULL DEFAULT 0,
    `overtime_pay` DOUBLE NOT NULL DEFAULT 0,
    `bonus` DOUBLE NOT NULL DEFAULT 0,
    `commission` DOUBLE NOT NULL DEFAULT 0,
    `gross_salary` DOUBLE NOT NULL,
    `income_tax` DOUBLE NOT NULL DEFAULT 0,
    `provident_fund` DOUBLE NOT NULL DEFAULT 0,
    `professional_tax` DOUBLE NOT NULL DEFAULT 0,
    `insurance` DOUBLE NOT NULL DEFAULT 0,
    `loan_deduction` DOUBLE NOT NULL DEFAULT 0,
    `other_deductions` DOUBLE NOT NULL DEFAULT 0,
    `total_deductions` DOUBLE NOT NULL DEFAULT 0,
    `net_salary` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `payment_method` VARCHAR(191) NULL,
    `payment_reference` VARCHAR(191) NULL,
    `paid_date` DATETIME(3) NULL,
    `working_days` INTEGER NULL,
    `actual_days` INTEGER NULL,
    `leave_days` INTEGER NULL DEFAULT 0,
    `overtime_hours` DOUBLE NULL DEFAULT 0,
    `grade_id` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `processed_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PayrollRecord_employee_id_pay_period_key`(`employee_id`, `pay_period`),
    PRIMARY KEY (`payroll_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Employee` (
    `employee_id` VARCHAR(191) NOT NULL,
    `employee_code` VARCHAR(191) NOT NULL,
    `first_name` VARCHAR(191) NOT NULL,
    `middle_name` VARCHAR(191) NULL,
    `last_name` VARCHAR(191) NOT NULL,
    `preferred_name` VARCHAR(191) NULL,
    `date_of_birth` DATETIME(3) NULL,
    `gender` VARCHAR(191) NULL,
    `marital_status` VARCHAR(191) NULL,
    `nationality` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `alternate_phone` VARCHAR(191) NULL,
    `emergency_contact_name` VARCHAR(191) NULL,
    `emergency_contact_phone` VARCHAR(191) NULL,
    `emergency_contact_relationship` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `state` VARCHAR(191) NULL,
    `postal_code` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `hire_date` DATETIME(3) NOT NULL,
    `employee_type` VARCHAR(191) NOT NULL,
    `employment_status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `job_title` VARCHAR(191) NOT NULL,
    `department` VARCHAR(191) NULL,
    `reporting_manager` VARCHAR(191) NULL,
    `work_location` VARCHAR(191) NULL,
    `employee_level` VARCHAR(191) NULL,
    `salary` DOUBLE NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `pay_frequency` VARCHAR(191) NULL,
    `bank_account_number` VARCHAR(191) NULL,
    `bank_name` VARCHAR(191) NULL,
    `ifsc_code` VARCHAR(191) NULL,
    `pan_number` VARCHAR(191) NULL,
    `annual_leave_days` INTEGER NOT NULL DEFAULT 21,
    `sick_leave_days` INTEGER NOT NULL DEFAULT 12,
    `profile_picture` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `payroll_grade_id` VARCHAR(191) NULL,

    UNIQUE INDEX `Employee_employee_code_key`(`employee_code`),
    UNIQUE INDEX `Employee_email_key`(`email`),
    PRIMARY KEY (`employee_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmployeeDocument` (
    `id` VARCHAR(191) NOT NULL,
    `employee_id` VARCHAR(191) NOT NULL,
    `document_type` VARCHAR(191) NOT NULL,
    `document_name` VARCHAR(191) NOT NULL,
    `file_path` VARCHAR(191) NULL,
    `file_size` INTEGER NULL,
    `mime_type` VARCHAR(191) NULL,
    `uploaded_by` VARCHAR(191) NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TrainingProgram` (
    `program_id` VARCHAR(191) NOT NULL,
    `program_name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `category` VARCHAR(191) NOT NULL,
    `duration_hours` INTEGER NULL,
    `instructor` VARCHAR(191) NULL,
    `max_participants` INTEGER NULL DEFAULT 25,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`program_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TrainingSession` (
    `session_id` VARCHAR(191) NOT NULL,
    `program_id` VARCHAR(191) NOT NULL,
    `session_name` VARCHAR(191) NOT NULL,
    `start_datetime` DATETIME(3) NOT NULL,
    `end_datetime` DATETIME(3) NOT NULL,
    `location` VARCHAR(191) NULL,
    `instructor` VARCHAR(191) NULL,
    `max_participants` INTEGER NULL DEFAULT 25,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SCHEDULED',
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`session_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TrainingEnrollment` (
    `enrollment_id` VARCHAR(191) NOT NULL,
    `session_id` VARCHAR(191) NOT NULL,
    `employee_id` VARCHAR(191) NOT NULL,
    `enrollment_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` VARCHAR(191) NOT NULL DEFAULT 'ENROLLED',
    `completion_date` DATETIME(3) NULL,
    `score` INTEGER NULL,
    `feedback` TEXT NULL,
    `certificate_issued` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `TrainingEnrollment_session_id_employee_id_key`(`session_id`, `employee_id`),
    PRIMARY KEY (`enrollment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TrainingDocument` (
    `document_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `document_type` VARCHAR(191) NOT NULL,
    `file_path` VARCHAR(191) NULL,
    `file_url` VARCHAR(191) NULL,
    `file_size` INTEGER NULL,
    `mime_type` VARCHAR(191) NULL,
    `version` VARCHAR(191) NOT NULL DEFAULT '1.0',
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`document_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TrainingProgramDocument` (
    `id` VARCHAR(191) NOT NULL,
    `program_id` VARCHAR(191) NOT NULL,
    `document_id` VARCHAR(191) NOT NULL,
    `is_mandatory` BOOLEAN NOT NULL DEFAULT false,
    `order_index` INTEGER NULL DEFAULT 0,

    UNIQUE INDEX `TrainingProgramDocument_program_id_document_id_key`(`program_id`, `document_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceRecord` (
    `attendance_id` VARCHAR(191) NOT NULL,
    `employee_id` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `check_in` DATETIME(3) NULL,
    `check_out` DATETIME(3) NULL,
    `total_hours` DOUBLE NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PRESENT',
    `remarks` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AttendanceRecord_employee_id_date_key`(`employee_id`, `date`),
    PRIMARY KEY (`attendance_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PerformanceReview` (
    `review_id` VARCHAR(191) NOT NULL,
    `employee_id` VARCHAR(191) NOT NULL,
    `review_period` VARCHAR(191) NOT NULL,
    `review_type` VARCHAR(191) NOT NULL,
    `review_date` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `overall_rating` DOUBLE NULL,
    `comments` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`review_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `social_media_accounts` (
    `id` VARCHAR(191) NOT NULL,
    `platform` VARCHAR(191) NOT NULL,
    `platform_name` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `profile_url` VARCHAR(191) NULL,
    `access_token` VARCHAR(191) NULL,
    `refresh_token` VARCHAR(191) NULL,
    `expires_at` DATETIME(3) NULL,
    `account_id` VARCHAR(191) NOT NULL,
    `profile_picture` VARCHAR(191) NULL,
    `followers_count` INTEGER NOT NULL DEFAULT 0,
    `following_count` INTEGER NOT NULL DEFAULT 0,
    `posts_count` INTEGER NOT NULL DEFAULT 0,
    `engagement_rate` DOUBLE NOT NULL DEFAULT 0,
    `is_connected` BOOLEAN NOT NULL DEFAULT true,
    `last_sync_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `campaigns` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `campaign_type` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NULL,
    `budget` DOUBLE NOT NULL DEFAULT 0,
    `target_audience` JSON NULL,
    `platforms` JSON NULL,
    `objective` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content_posts` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NULL,
    `content` VARCHAR(191) NOT NULL,
    `media_urls` JSON NULL,
    `hashtags` JSON NULL,
    `status` VARCHAR(191) NOT NULL,
    `post_type` VARCHAR(191) NOT NULL,
    `scheduled_at` DATETIME(3) NULL,
    `published_at` DATETIME(3) NULL,
    `platform_post_id` VARCHAR(191) NULL,
    `likes_count` INTEGER NOT NULL DEFAULT 0,
    `comments_count` INTEGER NOT NULL DEFAULT 0,
    `shares_count` INTEGER NOT NULL DEFAULT 0,
    `clicks_count` INTEGER NOT NULL DEFAULT 0,
    `reach` INTEGER NOT NULL DEFAULT 0,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `social_account_id` VARCHAR(191) NOT NULL,
    `campaign_id` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `social_analytics` (
    `id` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `platform` VARCHAR(191) NOT NULL,
    `followers_count` INTEGER NOT NULL DEFAULT 0,
    `following_count` INTEGER NOT NULL DEFAULT 0,
    `posts_count` INTEGER NOT NULL DEFAULT 0,
    `engagement_rate` DOUBLE NOT NULL DEFAULT 0,
    `reach` INTEGER NOT NULL DEFAULT 0,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `shares` INTEGER NOT NULL DEFAULT 0,
    `likes` INTEGER NOT NULL DEFAULT 0,
    `comments` INTEGER NOT NULL DEFAULT 0,
    `social_account_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `social_analytics_social_account_id_date_platform_key`(`social_account_id`, `date`, `platform`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `campaign_analytics` (
    `id` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `conversions` INTEGER NOT NULL DEFAULT 0,
    `spend` DOUBLE NOT NULL DEFAULT 0,
    `ctr` DOUBLE NOT NULL DEFAULT 0,
    `cpc` DOUBLE NOT NULL DEFAULT 0,
    `cpm` DOUBLE NOT NULL DEFAULT 0,
    `campaign_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `campaign_analytics_campaign_id_date_key`(`campaign_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `capa_records` (
    `capa_id` VARCHAR(191) NOT NULL,
    `capa_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `severity` VARCHAR(191) NOT NULL,
    `assigned_to` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `target_close_date` DATETIME(3) NULL,
    `estimated_cost_impact` DOUBLE NULL DEFAULT 0,
    `problem_description` TEXT NULL,
    `root_cause_analysis` TEXT NULL,
    `corrective_actions` TEXT NULL,
    `preventive_actions` TEXT NULL,
    `effectiveness_check` TEXT NULL,
    `verification_date` DATETIME(3) NULL,
    `current_step` VARCHAR(191) NULL DEFAULT 'Initial Investigation',
    `workflow_progress` INTEGER NOT NULL DEFAULT 0,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deviation_id` VARCHAR(191) NULL,

    UNIQUE INDEX `capa_records_capa_number_key`(`capa_number`),
    PRIMARY KEY (`capa_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `deviation_reports` (
    `deviation_id` VARCHAR(191) NOT NULL,
    `deviation_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `department` VARCHAR(191) NULL,
    `detected_by` VARCHAR(191) NOT NULL,
    `detailed_description` TEXT NULL,
    `immediate_action_taken` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'INVESTIGATION',
    `investigation_status` VARCHAR(191) NOT NULL DEFAULT 'In Progress',
    `occurrence_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reported_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `target_closure_date` DATETIME(3) NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `deviation_reports_deviation_number_key`(`deviation_number`),
    PRIMARY KEY (`deviation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `capa_workflow_steps` (
    `step_id` VARCHAR(191) NOT NULL,
    `capa_id` VARCHAR(191) NOT NULL,
    `step_name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `assigned_to` VARCHAR(191) NULL,
    `assigned_team` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `due_date` DATETIME(3) NULL,
    `completion_date` DATETIME(3) NULL,
    `comments` TEXT NULL,
    `evidence_files` VARCHAR(191) NULL,
    `order_index` INTEGER NOT NULL DEFAULT 0,
    `is_required` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`step_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `risk_assessments` (
    `risk_id` VARCHAR(191) NOT NULL,
    `risk_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `process` VARCHAR(191) NULL,
    `department` VARCHAR(191) NULL,
    `probability` INTEGER NOT NULL,
    `impact` INTEGER NOT NULL,
    `risk_score` INTEGER NOT NULL,
    `risk_level` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `current_controls` TEXT NULL,
    `proposed_mitigations` TEXT NULL,
    `owner` VARCHAR(191) NULL,
    `department_affected` VARCHAR(191) NULL,
    `business_impact` TEXT NULL,
    `review_date` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `risk_assessments_risk_number_key`(`risk_number`),
    PRIMARY KEY (`risk_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `risk_controls` (
    `control_id` VARCHAR(191) NOT NULL,
    `risk_id` VARCHAR(191) NULL,
    `control_description` VARCHAR(191) NOT NULL,
    `control_type` VARCHAR(191) NOT NULL,
    `frequency` VARCHAR(191) NOT NULL,
    `owner` VARCHAR(191) NULL,
    `effectiveness` VARCHAR(191) NOT NULL,
    `last_performed` DATETIME(3) NULL,
    `next_due` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`control_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `risk_mitigations` (
    `mitigation_id` VARCHAR(191) NOT NULL,
    `risk_id` VARCHAR(191) NOT NULL,
    `mitigation_action` VARCHAR(191) NOT NULL,
    `assigned_to` VARCHAR(191) NULL,
    `target_date` DATETIME(3) NULL,
    `completion_date` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PLANNED',
    `progress_percentage` INTEGER NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`mitigation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qa_tasks` (
    `task_id` VARCHAR(191) NOT NULL,
    `task_number` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `category` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'NOT_STARTED',
    `assigned_to` VARCHAR(191) NOT NULL,
    `assigned_employee` VARCHAR(191) NULL,
    `department` VARCHAR(191) NULL,
    `due_date` DATETIME(3) NULL,
    `estimated_hours` INTEGER NULL DEFAULT 1,
    `progress_percentage` INTEGER NOT NULL DEFAULT 0,
    `risk_level` VARCHAR(191) NULL,
    `material_id` VARCHAR(191) NULL,
    `checklist_items` TEXT NULL,
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `qa_tasks_task_number_key`(`task_number`),
    PRIMARY KEY (`task_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qa_assignments` (
    `assignment_id` VARCHAR(191) NOT NULL,
    `employee_name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `department` VARCHAR(191) NOT NULL,
    `location` VARCHAR(191) NULL,
    `shift` VARCHAR(191) NULL,
    `experience_level` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'AVAILABLE',
    `workload_percentage` INTEGER NOT NULL DEFAULT 0,
    `active_tasks` INTEGER NOT NULL DEFAULT 0,
    `completed_tasks` INTEGER NOT NULL DEFAULT 0,
    `skills` TEXT NULL,
    `certifications` TEXT NULL,
    `next_training_due` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`assignment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qc_materials` (
    `qc_material_id` VARCHAR(191) NOT NULL,
    `material_name` VARCHAR(191) NOT NULL,
    `material_code` VARCHAR(191) NOT NULL,
    `material_type` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NULL,
    `grade` VARCHAR(191) NULL,
    `supplier` VARCHAR(191) NULL,
    `supplier_id` VARCHAR(191) NULL,
    `initial_stock` INTEGER NULL DEFAULT 0,
    `current_stock` INTEGER NULL DEFAULT 0,
    `quality_score` DOUBLE NULL DEFAULT 0,
    `reference_number` VARCHAR(191) NULL,
    `batch_number` VARCHAR(191) NULL,
    `storage_conditions` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(191) NULL,
    `quality_status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `stock_score` VARCHAR(191) NULL,
    `job_id` VARCHAR(191) NULL,
    `tested_by` VARCHAR(191) NULL,
    `test_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `qc_materials_material_code_key`(`material_code`),
    PRIMARY KEY (`qc_material_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qc_material_tests` (
    `test_id` VARCHAR(191) NOT NULL,
    `qc_material_id` VARCHAR(191) NOT NULL,
    `test_name` VARCHAR(191) NOT NULL,
    `test_type` VARCHAR(191) NOT NULL,
    `acceptance_criteria` TEXT NULL,
    `sample_value` VARCHAR(191) NULL,
    `measured_value` DOUBLE NULL,
    `remarks` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `tested_by` VARCHAR(191) NULL,
    `test_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`test_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qc_protocols` (
    `protocol_id` VARCHAR(191) NOT NULL,
    `material_type` VARCHAR(191) NOT NULL,
    `priority` VARCHAR(191) NOT NULL,
    `material_id` VARCHAR(191) NOT NULL,
    `material_code` VARCHAR(191) NULL,
    `protocol_name` VARCHAR(191) NOT NULL,
    `qc_tests` TEXT NULL,
    `acceptance_criteria` TEXT NULL,
    `sampling_plan` VARCHAR(191) NULL,
    `test_frequency` VARCHAR(191) NULL,
    `pharma_compliance` VARCHAR(191) NULL,
    `ip_reference` VARCHAR(191) NULL,
    `bp_reference` VARCHAR(191) NULL,
    `gmp_guideline` VARCHAR(191) NULL,
    `fda_guideline` VARCHAR(191) NULL,
    `attachments` TEXT NULL,
    `image_url` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`protocol_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qc_test_configurations` (
    `test_config_id` VARCHAR(191) NOT NULL,
    `test_name` VARCHAR(191) NOT NULL,
    `test_code` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `test_method` VARCHAR(191) NOT NULL,
    `expected_range` VARCHAR(191) NULL,
    `units` VARCHAR(191) NULL,
    `acceptance_criteria` TEXT NULL,
    `is_mandatory` BOOLEAN NOT NULL DEFAULT false,
    `priority` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `qc_test_configurations_test_code_key`(`test_code`),
    PRIMARY KEY (`test_config_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qc_material_test_assignments` (
    `assignment_id` VARCHAR(191) NOT NULL,
    `material_type` VARCHAR(191) NOT NULL,
    `material_name` VARCHAR(191) NOT NULL,
    `material_code` VARCHAR(191) NOT NULL,
    `job_id` VARCHAR(191) NULL,
    `test_config_id` VARCHAR(191) NOT NULL,
    `is_assigned` BOOLEAN NOT NULL DEFAULT true,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `assigned_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completed_date` DATETIME(3) NULL,
    `test_results` TEXT NULL,
    `qc_status` VARCHAR(191) NOT NULL DEFAULT 'QC-PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`assignment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_QCChecklistToQCInstruction` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_QCChecklistToQCInstruction_AB_unique`(`A`, `B`),
    INDEX `_QCChecklistToQCInstruction_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_CampaignToSocialMediaAccount` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_CampaignToSocialMediaAccount_AB_unique`(`A`, `B`),
    INDEX `_CampaignToSocialMediaAccount_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CustomerPOC` ADD CONSTRAINT `CustomerPOC_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `Customer`(`customer_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CustomerDocument` ADD CONSTRAINT `CustomerDocument_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `Customer`(`customer_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupplierPOC` ADD CONSTRAINT `SupplierPOC_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupplierRawMaterial` ADD CONSTRAINT `SupplierRawMaterial_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupplierRawMaterial` ADD CONSTRAINT `SupplierRawMaterial_raw_material_id_fkey` FOREIGN KEY (`raw_material_id`) REFERENCES `RawMaterial`(`raw_material_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Stock` ADD CONSTRAINT `Stock_raw_material_id_fkey` FOREIGN KEY (`raw_material_id`) REFERENCES `RawMaterial`(`raw_material_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Stock` ADD CONSTRAINT `Stock_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `Warehouse`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockMovement` ADD CONSTRAINT `StockMovement_raw_material_id_fkey` FOREIGN KEY (`raw_material_id`) REFERENCES `RawMaterial`(`raw_material_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockMovement` ADD CONSTRAINT `StockMovement_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `Warehouse`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQSupplierInvite` ADD CONSTRAINT `RFQSupplierInvite_rfq_id_fkey` FOREIGN KEY (`rfq_id`) REFERENCES `RFQ`(`rfq_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQSupplierInvite` ADD CONSTRAINT `RFQSupplierInvite_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQResponse` ADD CONSTRAINT `RFQResponse_rfq_id_fkey` FOREIGN KEY (`rfq_id`) REFERENCES `RFQ`(`rfq_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQResponse` ADD CONSTRAINT `RFQResponse_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQDetail` ADD CONSTRAINT `RFQDetail_rfq_id_fkey` FOREIGN KEY (`rfq_id`) REFERENCES `RFQ`(`rfq_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RFQApproval` ADD CONSTRAINT `RFQApproval_rfq_id_fkey` FOREIGN KEY (`rfq_id`) REFERENCES `RFQ`(`rfq_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_raw_material_id_fkey` FOREIGN KEY (`raw_material_id`) REFERENCES `RawMaterial`(`raw_material_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_rfq_id_fkey` FOREIGN KEY (`rfq_id`) REFERENCES `RFQ`(`rfq_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseOrder` ADD CONSTRAINT `PurchaseOrder_supplier_person_id_fkey` FOREIGN KEY (`supplier_person_id`) REFERENCES `SupplierPOC`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_po_id_fkey` FOREIGN KEY (`po_id`) REFERENCES `PurchaseOrder`(`po_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `Customer`(`customer_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BOM` ADD CONSTRAINT `BOM_finished_good_id_fkey` FOREIGN KEY (`finished_good_id`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BOMItem` ADD CONSTRAINT `BOMItem_bom_id_fkey` FOREIGN KEY (`bom_id`) REFERENCES `BOM`(`bom_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BOMItem` ADD CONSTRAINT `BOMItem_raw_material_id_fkey` FOREIGN KEY (`raw_material_id`) REFERENCES `RawMaterial`(`raw_material_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BOMSubAssembly` ADD CONSTRAINT `BOMSubAssembly_bom_id_fkey` FOREIGN KEY (`bom_id`) REFERENCES `BOM`(`bom_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BOMSubAssembly` ADD CONSTRAINT `BOMSubAssembly_sub_bom_id_fkey` FOREIGN KEY (`sub_bom_id`) REFERENCES `BOM`(`bom_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductionOrder` ADD CONSTRAINT `ProductionOrder_sku_product_fkey` FOREIGN KEY (`sku_product`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductionOrder` ADD CONSTRAINT `ProductionOrder_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `Customer`(`customer_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Job` ADD CONSTRAINT `Job_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `ProductionOrder`(`order_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Job` ADD CONSTRAINT `Job_finished_good_id_fkey` FOREIGN KEY (`finished_good_id`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Equipment` ADD CONSTRAINT `Equipment_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `Warehouse`(`location_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EquipmentMaintenance` ADD CONSTRAINT `EquipmentMaintenance_equipment_id_fkey` FOREIGN KEY (`equipment_id`) REFERENCES `Equipment`(`equipment_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductionSchedule` ADD CONSTRAINT `ProductionSchedule_equipment_id_fkey` FOREIGN KEY (`equipment_id`) REFERENCES `Equipment`(`equipment_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductionSchedule` ADD CONSTRAINT `ProductionSchedule_job_id_fkey` FOREIGN KEY (`job_id`) REFERENCES `Job`(`job_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductionSchedule` ADD CONSTRAINT `ProductionSchedule_finished_good_id_fkey` FOREIGN KEY (`finished_good_id`) REFERENCES `FinishedGood`(`finished_good_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LeadProduct` ADD CONSTRAINT `LeadProduct_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `Lead`(`lead_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LeadActivity` ADD CONSTRAINT `LeadActivity_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `Lead`(`lead_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OpportunityProduct` ADD CONSTRAINT `OpportunityProduct_opportunity_id_fkey` FOREIGN KEY (`opportunity_id`) REFERENCES `Opportunity`(`opportunity_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OpportunityActivity` ADD CONSTRAINT `OpportunityActivity_opportunity_id_fkey` FOREIGN KEY (`opportunity_id`) REFERENCES `Opportunity`(`opportunity_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QCBatch` ADD CONSTRAINT `QCBatch_production_order_id_fkey` FOREIGN KEY (`production_order_id`) REFERENCES `ProductionOrder`(`order_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QCBatch` ADD CONSTRAINT `QCBatch_checklist_id_fkey` FOREIGN KEY (`checklist_id`) REFERENCES `QCChecklist`(`checklist_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QCWorkflowStep` ADD CONSTRAINT `QCWorkflowStep_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `QCBatch`(`batch_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QCResult` ADD CONSTRAINT `QCResult_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `QCBatch`(`batch_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `QCResult` ADD CONSTRAINT `QCResult_instruction_id_fkey` FOREIGN KEY (`instruction_id`) REFERENCES `QCInstruction`(`instruction_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_invoice_id_fkey` FOREIGN KEY (`invoice_id`) REFERENCES `Invoice`(`invoice_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesInvoice` ADD CONSTRAINT `SalesInvoice_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `Shipment`(`shipment_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesInvoice` ADD CONSTRAINT `SalesInvoice_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `Customer`(`customer_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Shipment` ADD CONSTRAINT `Shipment_provider_id_fkey` FOREIGN KEY (`provider_id`) REFERENCES `LogisticsProvider`(`provider_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Shipment` ADD CONSTRAINT `Shipment_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `QCBatch`(`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ShipmentTracking` ADD CONSTRAINT `ShipmentTracking_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `Shipment`(`shipment_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Return` ADD CONSTRAINT `Return_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `Shipment`(`shipment_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Route` ADD CONSTRAINT `Route_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `Shipment`(`shipment_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ShipmentChecklist` ADD CONSTRAINT `ShipmentChecklist_shipment_id_fkey` FOREIGN KEY (`shipment_id`) REFERENCES `Shipment`(`shipment_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PayrollRecord` ADD CONSTRAINT `PayrollRecord_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `Employee`(`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PayrollRecord` ADD CONSTRAINT `PayrollRecord_grade_id_fkey` FOREIGN KEY (`grade_id`) REFERENCES `PayrollGrade`(`grade_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Employee` ADD CONSTRAINT `Employee_payroll_grade_id_fkey` FOREIGN KEY (`payroll_grade_id`) REFERENCES `PayrollGrade`(`grade_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmployeeDocument` ADD CONSTRAINT `EmployeeDocument_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `Employee`(`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TrainingSession` ADD CONSTRAINT `TrainingSession_program_id_fkey` FOREIGN KEY (`program_id`) REFERENCES `TrainingProgram`(`program_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TrainingEnrollment` ADD CONSTRAINT `TrainingEnrollment_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `TrainingSession`(`session_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TrainingEnrollment` ADD CONSTRAINT `TrainingEnrollment_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `Employee`(`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TrainingProgramDocument` ADD CONSTRAINT `TrainingProgramDocument_program_id_fkey` FOREIGN KEY (`program_id`) REFERENCES `TrainingProgram`(`program_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TrainingProgramDocument` ADD CONSTRAINT `TrainingProgramDocument_document_id_fkey` FOREIGN KEY (`document_id`) REFERENCES `TrainingDocument`(`document_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceRecord` ADD CONSTRAINT `AttendanceRecord_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `Employee`(`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PerformanceReview` ADD CONSTRAINT `PerformanceReview_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `Employee`(`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `content_posts` ADD CONSTRAINT `content_posts_social_account_id_fkey` FOREIGN KEY (`social_account_id`) REFERENCES `social_media_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `content_posts` ADD CONSTRAINT `content_posts_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `social_analytics` ADD CONSTRAINT `social_analytics_social_account_id_fkey` FOREIGN KEY (`social_account_id`) REFERENCES `social_media_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `campaign_analytics` ADD CONSTRAINT `campaign_analytics_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `capa_records` ADD CONSTRAINT `capa_records_deviation_id_fkey` FOREIGN KEY (`deviation_id`) REFERENCES `deviation_reports`(`deviation_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `capa_workflow_steps` ADD CONSTRAINT `capa_workflow_steps_capa_id_fkey` FOREIGN KEY (`capa_id`) REFERENCES `capa_records`(`capa_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `risk_controls` ADD CONSTRAINT `risk_controls_risk_id_fkey` FOREIGN KEY (`risk_id`) REFERENCES `risk_assessments`(`risk_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `risk_mitigations` ADD CONSTRAINT `risk_mitigations_risk_id_fkey` FOREIGN KEY (`risk_id`) REFERENCES `risk_assessments`(`risk_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `qc_materials` ADD CONSTRAINT `qc_materials_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier`(`supplier_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `qc_material_tests` ADD CONSTRAINT `qc_material_tests_qc_material_id_fkey` FOREIGN KEY (`qc_material_id`) REFERENCES `qc_materials`(`qc_material_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `qc_protocols` ADD CONSTRAINT `qc_protocols_material_id_fkey` FOREIGN KEY (`material_id`) REFERENCES `qc_materials`(`qc_material_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `qc_material_test_assignments` ADD CONSTRAINT `qc_material_test_assignments_test_config_id_fkey` FOREIGN KEY (`test_config_id`) REFERENCES `qc_test_configurations`(`test_config_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_QCChecklistToQCInstruction` ADD CONSTRAINT `_QCChecklistToQCInstruction_A_fkey` FOREIGN KEY (`A`) REFERENCES `QCChecklist`(`checklist_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_QCChecklistToQCInstruction` ADD CONSTRAINT `_QCChecklistToQCInstruction_B_fkey` FOREIGN KEY (`B`) REFERENCES `QCInstruction`(`instruction_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_CampaignToSocialMediaAccount` ADD CONSTRAINT `_CampaignToSocialMediaAccount_A_fkey` FOREIGN KEY (`A`) REFERENCES `campaigns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_CampaignToSocialMediaAccount` ADD CONSTRAINT `_CampaignToSocialMediaAccount_B_fkey` FOREIGN KEY (`B`) REFERENCES `social_media_accounts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
