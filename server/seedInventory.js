import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedInventory() {
  console.log('🌱 Starting inventory management seed...');

  try {
    // Clear existing data
    await prisma.inventoryAdjustment.deleteMany({});
    await prisma.inventoryTransaction.deleteMany({});
    await prisma.inventoryStockLocation.deleteMany({});
    await prisma.inventoryBatch.deleteMany({});
    await prisma.inventoryBin.deleteMany({});
    await prisma.inventoryWarehouse.deleteMany({});
    await prisma.inventoryItem.deleteMany({});
    console.log('✓ Cleared existing inventory data');

    // ============ CREATE WAREHOUSES ============
    const warehouses = await Promise.all([
      prisma.inventoryWarehouse.create({
        data: {
          warehouse_name: 'Main Warehouse',
          location_code: 'WH-001',
          address: '123 Industrial Park, City, State',
          contact_person: 'John Manager',
          phone: '+91-9876543210',
          status: 'active',
        },
      }),
      prisma.inventoryWarehouse.create({
        data: {
          warehouse_name: 'Secondary Warehouse',
          location_code: 'WH-002',
          address: '456 Logistics Road, City, State',
          contact_person: 'Sarah Supervisor',
          phone: '+91-9876543211',
          status: 'active',
        },
      }),
      prisma.inventoryWarehouse.create({
        data: {
          warehouse_name: 'Quality Control Store',
          location_code: 'WH-003',
          address: '789 Testing Lane, City, State',
          contact_person: 'Mike QC',
          phone: '+91-9876543212',
          status: 'active',
        },
      }),
    ]);
    console.log(`✓ Created ${warehouses.length} warehouses`);

    // ============ CREATE BINS ============
    const bins = await Promise.all([
      // Main Warehouse Bins
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[0].warehouse_id,
          bin_code: 'A-01-01',
          bin_name: 'Aisle A, Shelf 1, Level 1',
          aisle: 'A',
          shelf: '1',
          level: 1,
          bin_type: 'standard',
          capacity_units: 100,
        },
      }),
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[0].warehouse_id,
          bin_code: 'A-01-02',
          bin_name: 'Aisle A, Shelf 1, Level 2',
          aisle: 'A',
          shelf: '1',
          level: 2,
          bin_type: 'standard',
          capacity_units: 100,
        },
      }),
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[0].warehouse_id,
          bin_code: 'B-02-01',
          bin_name: 'Aisle B, Shelf 2, Level 1',
          aisle: 'B',
          shelf: '2',
          level: 1,
          bin_type: 'racking',
          capacity_units: 200,
        },
      }),
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[0].warehouse_id,
          bin_code: 'P-01-00',
          bin_name: 'Pallet Rack 1',
          aisle: 'P',
          shelf: '1',
          level: 0,
          bin_type: 'pallet',
          capacity_units: 500,
        },
      }),
      // Secondary Warehouse Bins
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[1].warehouse_id,
          bin_code: 'C-01-01',
          bin_name: 'Aisle C, Shelf 1, Level 1',
          aisle: 'C',
          shelf: '1',
          level: 1,
          bin_type: 'standard',
          capacity_units: 100,
        },
      }),
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[1].warehouse_id,
          bin_code: 'D-02-01',
          bin_name: 'Aisle D, Shelf 2, Level 1',
          aisle: 'D',
          shelf: '2',
          level: 1,
          bin_type: 'racking',
          capacity_units: 200,
        },
      }),
      // QC Warehouse Bins
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[2].warehouse_id,
          bin_code: 'QC-01-01',
          bin_name: 'QC Sample Bin 1',
          aisle: 'QC',
          shelf: '1',
          level: 1,
          bin_type: 'standard',
          capacity_units: 50,
        },
      }),
      prisma.inventoryBin.create({
        data: {
          warehouse_id: warehouses[2].warehouse_id,
          bin_code: 'QC-02-01',
          bin_name: 'QC Sample Bin 2',
          aisle: 'QC',
          shelf: '2',
          level: 1,
          bin_type: 'standard',
          capacity_units: 50,
        },
      }),
    ]);
    console.log(`✓ Created ${bins.length} bins`);

    // ============ CREATE INVENTORY ITEMS ============
    const items = await Promise.all([
      prisma.inventoryItem.create({
        data: {
          item_code: 'RAW-001',
          item_name: 'Stainless Steel Sheets',
          category: 'Raw Materials',
          description: 'Grade 304 Stainless Steel Sheets 2mm thickness',
          unit_of_measure: 'kg',
          batch_enabled: true,
          reorder_level: 500,
          reorder_quantity: 2000,
          unit_cost: 450.00,
          lead_time_days: 14,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'RAW-002',
          item_name: 'Aluminum Alloy Bars',
          category: 'Raw Materials',
          description: '6061 Aluminum Alloy Bars 50x50mm',
          unit_of_measure: 'kg',
          batch_enabled: true,
          reorder_level: 300,
          reorder_quantity: 1500,
          unit_cost: 350.00,
          lead_time_days: 10,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'RAW-003',
          item_name: 'Brass Fittings',
          category: 'Raw Materials',
          description: 'Brass coupling fittings 1/2 inch',
          unit_of_measure: 'pieces',
          batch_enabled: true,
          reorder_level: 200,
          reorder_quantity: 1000,
          unit_cost: 85.00,
          lead_time_days: 7,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'COMP-001',
          item_name: 'Motor Assembly Unit',
          category: 'Components',
          description: '3 HP Electric Motor Assembly with coupling',
          unit_of_measure: 'pieces',
          batch_enabled: true,
          reorder_level: 50,
          reorder_quantity: 200,
          unit_cost: 12500.00,
          lead_time_days: 21,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'COMP-002',
          item_name: 'Control Panel Enclosure',
          category: 'Components',
          description: 'IP65 Control Panel Enclosure 400x300x200mm',
          unit_of_measure: 'pieces',
          batch_enabled: true,
          reorder_level: 30,
          reorder_quantity: 100,
          unit_cost: 8500.00,
          lead_time_days: 14,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'CHEM-001',
          item_name: 'Industrial Lubricant',
          category: 'Chemicals',
          description: 'Multi-purpose industrial lubricant ISO VG 32',
          unit_of_measure: 'liters',
          batch_enabled: true,
          reorder_level: 100,
          reorder_quantity: 500,
          unit_cost: 250.00,
          lead_time_days: 7,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'CHEM-002',
          item_name: 'Cleaning Solvent',
          category: 'Chemicals',
          description: 'Industrial cleaning solvent for degreasing',
          unit_of_measure: 'liters',
          batch_enabled: true,
          reorder_level: 50,
          reorder_quantity: 200,
          unit_cost: 180.00,
          lead_time_days: 5,
          status: 'active',
        },
      }),
      prisma.inventoryItem.create({
        data: {
          item_code: 'PACK-001',
          item_name: 'Packaging Cartons',
          category: 'Packaging',
          description: 'Standard corrugated carton boxes 400x300x250mm',
          unit_of_measure: 'pieces',
          batch_enabled: false,
          reorder_level: 500,
          reorder_quantity: 2000,
          unit_cost: 45.00,
          lead_time_days: 3,
          status: 'active',
        },
      }),
    ]);
    console.log(`✓ Created ${items.length} inventory items`);

    // ============ CREATE BATCHES ============
    const batches = await Promise.all([
      prisma.inventoryBatch.create({
        data: {
          item_id: items[0].item_id, // Stainless Steel Sheets
          batch_number: 'BATCH-SS-001',
          manufacturing_date: new Date('2025-11-01'),
          expiry_date: new Date('2026-11-01'),
          quantity_produced: 5000,
          quantity_on_hand: 4500,
          status: 'active',
        },
      }),
      prisma.inventoryBatch.create({
        data: {
          item_id: items[0].item_id,
          batch_number: 'BATCH-SS-002',
          manufacturing_date: new Date('2025-12-01'),
          expiry_date: new Date('2026-12-01'),
          quantity_produced: 3000,
          quantity_on_hand: 3000,
          status: 'active',
        },
      }),
      prisma.inventoryBatch.create({
        data: {
          item_id: items[1].item_id, // Aluminum Alloy Bars
          batch_number: 'BATCH-AA-001',
          manufacturing_date: new Date('2025-11-15'),
          expiry_date: new Date('2026-11-15'),
          quantity_produced: 2000,
          quantity_on_hand: 1800,
          status: 'active',
        },
      }),
      prisma.inventoryBatch.create({
        data: {
          item_id: items[2].item_id, // Brass Fittings
          batch_number: 'BATCH-BF-001',
          manufacturing_date: new Date('2025-12-01'),
          expiry_date: new Date('2026-06-01'),
          quantity_produced: 1500,
          quantity_on_hand: 1400,
          status: 'active',
        },
      }),
      prisma.inventoryBatch.create({
        data: {
          item_id: items[3].item_id, // Motor Assembly
          batch_number: 'BATCH-MA-001',
          manufacturing_date: new Date('2025-10-15'),
          expiry_date: new Date('2027-10-15'),
          quantity_produced: 300,
          quantity_on_hand: 280,
          status: 'active',
        },
      }),
      prisma.inventoryBatch.create({
        data: {
          item_id: items[5].item_id, // Lubricant
          batch_number: 'BATCH-LUB-001',
          manufacturing_date: new Date('2025-09-01'),
          expiry_date: new Date('2027-09-01'),
          quantity_produced: 1000,
          quantity_on_hand: 650,
          status: 'active',
        },
      }),
    ]);
    console.log(`✓ Created ${batches.length} batches`);

    // ============ CREATE STOCK LOCATIONS ============
    const stockLocations = await Promise.all([
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[0].item_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[0].bin_id,
          batch_id: batches[0].batch_id,
          quantity_on_hand: 2000,
          quantity_reserved: 500,
          quantity_available: 1500,
        },
      }),
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[0].item_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[1].bin_id,
          batch_id: batches[1].batch_id,
          quantity_on_hand: 2500,
          quantity_reserved: 0,
          quantity_available: 2500,
        },
      }),
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[1].item_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[2].bin_id,
          batch_id: batches[2].batch_id,
          quantity_on_hand: 1800,
          quantity_reserved: 200,
          quantity_available: 1600,
        },
      }),
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[2].item_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[0].bin_id,
          batch_id: batches[3].batch_id,
          quantity_on_hand: 1400,
          quantity_reserved: 100,
          quantity_available: 1300,
        },
      }),
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[3].item_id,
          warehouse_id: warehouses[1].warehouse_id,
          bin_id: bins[4].bin_id,
          batch_id: batches[4].batch_id,
          quantity_on_hand: 280,
          quantity_reserved: 50,
          quantity_available: 230,
        },
      }),
      prisma.inventoryStockLocation.create({
        data: {
          item_id: items[5].item_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[3].bin_id,
          batch_id: batches[5].batch_id,
          quantity_on_hand: 650,
          quantity_reserved: 50,
          quantity_available: 600,
        },
      }),
    ]);
    console.log(`✓ Created ${stockLocations.length} stock locations`);

    // ============ CREATE TRANSACTIONS ============
    const transactions = await Promise.all([
      prisma.inventoryTransaction.create({
        data: {
          transaction_type: 'IN',
          item_id: items[0].item_id,
          batch_id: batches[0].batch_id,
          to_warehouse_id: warehouses[0].warehouse_id,
          to_bin_id: bins[0].bin_id,
          quantity: 2000,
          unit_cost: 450.00,
          reference_number: 'PO-2025-001',
          reference_type: 'PO',
          notes: 'Received from supplier - Quality OK',
          transaction_date: new Date('2025-12-10'),
          created_by: 'admin@d4manufacturing.com',
        },
      }),
      prisma.inventoryTransaction.create({
        data: {
          transaction_type: 'IN',
          item_id: items[1].item_id,
          batch_id: batches[2].batch_id,
          to_warehouse_id: warehouses[0].warehouse_id,
          to_bin_id: bins[2].bin_id,
          quantity: 1800,
          unit_cost: 350.00,
          reference_number: 'PO-2025-002',
          reference_type: 'PO',
          notes: 'Aluminum bars - verified with supplier specs',
          transaction_date: new Date('2025-12-08'),
          created_by: 'admin@d4manufacturing.com',
        },
      }),
      prisma.inventoryTransaction.create({
        data: {
          transaction_type: 'OUT',
          item_id: items[0].item_id,
          batch_id: batches[0].batch_id,
          from_warehouse_id: warehouses[0].warehouse_id,
          from_bin_id: bins[0].bin_id,
          quantity: 500,
          unit_cost: 450.00,
          reference_number: 'MO-2025-001',
          reference_type: 'MO',
          notes: 'Issued for manufacturing order - Assembly Line 1',
          transaction_date: new Date('2025-12-12'),
          created_by: 'admin@d4manufacturing.com',
        },
      }),
      prisma.inventoryTransaction.create({
        data: {
          transaction_type: 'TRANSFER',
          item_id: items[2].item_id,
          batch_id: batches[3].batch_id,
          from_warehouse_id: warehouses[0].warehouse_id,
          from_bin_id: bins[0].bin_id,
          to_warehouse_id: warehouses[1].warehouse_id,
          to_bin_id: bins[4].bin_id,
          quantity: 300,
          unit_cost: 85.00,
          reference_number: 'TR-2025-001',
          reference_type: 'Transfer',
          notes: 'Transferred to secondary warehouse for better availability',
          transaction_date: new Date('2025-12-11'),
          created_by: 'admin@d4manufacturing.com',
        },
      }),
      prisma.inventoryTransaction.create({
        data: {
          transaction_type: 'OUT',
          item_id: items[5].item_id,
          batch_id: batches[5].batch_id,
          from_warehouse_id: warehouses[0].warehouse_id,
          from_bin_id: bins[3].bin_id,
          quantity: 50,
          unit_cost: 250.00,
          reference_number: 'USAGE-001',
          reference_type: 'Manual',
          notes: 'Used for machinery maintenance',
          transaction_date: new Date('2025-12-13'),
          created_by: 'admin@d4manufacturing.com',
        },
      }),
    ]);
    console.log(`✓ Created ${transactions.length} transactions`);

    // ============ CREATE ADJUSTMENTS ============
    const adjustments = await Promise.all([
      prisma.inventoryAdjustment.create({
        data: {
          adjustment_type: 'PHYSICAL_COUNT',
          item_id: items[0].item_id,
          batch_id: batches[0].batch_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[0].bin_id,
          quantity_counted: 1980,
          quantity_expected: 2000,
          variance_qty: -20,
          variance_reason: 'Inventory variance - material loss',
          adjusted_by: 'admin@d4manufacturing.com',
          adjustment_date: new Date('2025-12-14'),
          approval_status: 'approved',
          approved_by: 'admin@d4manufacturing.com',
          notes: 'Physical count completed - 20 units variance',
        },
      }),
      prisma.inventoryAdjustment.create({
        data: {
          adjustment_type: 'DAMAGE',
          item_id: items[1].item_id,
          batch_id: batches[2].batch_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[2].bin_id,
          quantity_counted: 50,
          quantity_expected: 50,
          variance_qty: 0,
          variance_reason: 'Units damaged during handling - scrapped',
          adjusted_by: 'admin@d4manufacturing.com',
          adjustment_date: new Date('2025-12-13'),
          approval_status: 'pending',
          approved_by: null,
          notes: '50 units damaged - removal in progress',
        },
      }),
      prisma.inventoryAdjustment.create({
        data: {
          adjustment_type: 'EXPIRY',
          item_id: items[5].item_id,
          batch_id: batches[5].batch_id,
          warehouse_id: warehouses[0].warehouse_id,
          bin_id: bins[3].bin_id,
          quantity_counted: 100,
          quantity_expected: 100,
          variance_qty: 0,
          variance_reason: 'Batch approaching expiry - moved to reserve',
          adjusted_by: 'admin@d4manufacturing.com',
          adjustment_date: new Date('2025-12-15'),
          approval_status: 'approved',
          approved_by: 'admin@d4manufacturing.com',
          notes: 'Batch expires in 60 days - flagged for prioritization',
        },
      }),
    ]);
    console.log(`✓ Created ${adjustments.length} adjustments`);

    console.log('\n✅ Inventory management seed completed successfully!');
    console.log(`\n📊 Summary:`);
    console.log(`   • Warehouses: ${warehouses.length}`);
    console.log(`   • Bins: ${bins.length}`);
    console.log(`   • Items: ${items.length}`);
    console.log(`   • Batches: ${batches.length}`);
    console.log(`   • Stock Locations: ${stockLocations.length}`);
    console.log(`   • Transactions: ${transactions.length}`);
    console.log(`   • Adjustments: ${adjustments.length}`);
  } catch (error) {
    console.error('❌ Error seeding inventory:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedInventory().catch(console.error);
