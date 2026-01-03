-- CreateTable
CREATE TABLE `BOMPackingMaterial` (
    `bom_packing_id` VARCHAR(191) NOT NULL,
    `bom_id` VARCHAR(191) NOT NULL,
    `material_type` VARCHAR(191) NOT NULL,
    `material_name` VARCHAR(191) NOT NULL,
    `material_description` VARCHAR(191) NULL,
    `quantity` DOUBLE NOT NULL,
    `uom` VARCHAR(191) NOT NULL,
    `unit_cost` DOUBLE NULL,
    `supplier_name` VARCHAR(191) NULL,

    PRIMARY KEY (`bom_packing_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BOMPackingMaterial` ADD CONSTRAINT `BOMPackingMaterial_bom_id_fkey` FOREIGN KEY (`bom_id`) REFERENCES `BOM`(`bom_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
