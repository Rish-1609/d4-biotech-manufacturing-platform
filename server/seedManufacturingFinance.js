import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedManufacturingFinanceData() {
  console.log('Seeding Manufacturing Finance Data...');

  try {
    // ============ SEED PRODUCTION COSTS ============
    console.log('Seeding Production Costs...');

    const productionCosts = await Promise.all([
      prisma.productionCost.upsert({
        where: { batch_number: 'BATCH-2024-001' },
        update: {},
        create: {
          batch_number: 'BATCH-2024-001',
          product_id: 'PROD-001',
          product_name: 'Paracetamol 500mg Tablets',
          material_cost: 45000,
          material_qty: 100,
          material_uom: 'KG',
          labor_hours: 16,
          labor_cost_per_hour: 500,
          total_labor_cost: 8000,
          manufacturing_overhead: 5000,
          allocation_method: 'machine_hours',
          total_production_cost: 58000,
          cost_per_unit: 580,
          status: 'completed',
          completion_percentage: 100,
          created_by: 'system',
          notes: 'Batch completed successfully with no deviations',
        },
      }),
      prisma.productionCost.upsert({
        where: { batch_number: 'BATCH-2024-002' },
        update: {},
        create: {
          batch_number: 'BATCH-2024-002',
          product_id: 'PROD-002',
          product_name: 'Amoxicillin 250mg Capsules',
          material_cost: 72000,
          material_qty: 200,
          material_uom: 'KG',
          labor_hours: 24,
          labor_cost_per_hour: 500,
          total_labor_cost: 12000,
          manufacturing_overhead: 7500,
          allocation_method: 'labor_hours',
          total_production_cost: 91500,
          cost_per_unit: 457.5,
          status: 'in-progress',
          completion_percentage: 75,
          created_by: 'system',
          notes: 'Batch in final stages of production',
        },
      }),
      prisma.productionCost.upsert({
        where: { batch_number: 'BATCH-2024-003' },
        update: {},
        create: {
          batch_number: 'BATCH-2024-003',
          product_id: 'PROD-003',
          product_name: 'Ibuprofen 400mg Tablets',
          material_cost: 38000,
          material_qty: 150,
          material_uom: 'KG',
          labor_hours: 12,
          labor_cost_per_hour: 500,
          total_labor_cost: 6000,
          manufacturing_overhead: 4000,
          allocation_method: 'units',
          total_production_cost: 48000,
          cost_per_unit: 320,
          status: 'planned',
          completion_percentage: 0,
          created_by: 'system',
          notes: 'Batch awaiting raw materials',
        },
      }),
      prisma.productionCost.upsert({
        where: { batch_number: 'BATCH-2024-004' },
        update: {},
        create: {
          batch_number: 'BATCH-2024-004',
          product_id: 'PROD-001',
          product_name: 'Paracetamol 500mg Tablets',
          material_cost: 46500,
          material_qty: 105,
          material_uom: 'KG',
          labor_hours: 17,
          labor_cost_per_hour: 500,
          total_labor_cost: 8500,
          manufacturing_overhead: 5200,
          allocation_method: 'machine_hours',
          total_production_cost: 60200,
          cost_per_unit: 574.76,
          status: 'completed',
          completion_percentage: 100,
          created_by: 'system',
          notes: 'Completed with minor cost overrun due to additional quality checks',
        },
      }),
      prisma.productionCost.upsert({
        where: { batch_number: 'BATCH-2024-005' },
        update: {},
        create: {
          batch_number: 'BATCH-2024-005',
          product_id: 'PROD-004',
          product_name: 'Cefuroxime 500mg Syrup',
          material_cost: 28000,
          material_qty: 50,
          material_uom: 'LT',
          labor_hours: 8,
          labor_cost_per_hour: 500,
          total_labor_cost: 4000,
          manufacturing_overhead: 3000,
          allocation_method: 'labor_hours',
          total_production_cost: 35000,
          cost_per_unit: 700,
          status: 'in-progress',
          completion_percentage: 50,
          created_by: 'system',
          notes: 'Ongoing production process',
        },
      }),
    ]);

    console.log(`✅ Created ${productionCosts.length} production cost records`);

    // ============ SEED INVENTORY VALUATIONS ============
    console.log('Seeding Inventory Valuations...');

    const inventoryItems = await Promise.all([
      prisma.inventoryValuation.upsert({
        where: { item_code: 'RM-001' },
        update: {
          quantity_on_hand: 500,
          unit_cost: 45,
          total_value: 22500,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'RM-001',
          item_name: 'Paracetamol Powder',
          category: 'raw_material',
          quantity_on_hand: 500,
          unit_cost: 45,
          total_value: 22500,
          valuation_method: 'FIFO',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'RM-002' },
        update: {
          quantity_on_hand: 300,
          unit_cost: 120,
          total_value: 36000,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'RM-002',
          item_name: 'Amoxicillin Powder',
          category: 'raw_material',
          quantity_on_hand: 300,
          unit_cost: 120,
          total_value: 36000,
          valuation_method: 'FIFO',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'RM-003' },
        update: {
          quantity_on_hand: 400,
          unit_cost: 55,
          total_value: 22000,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'RM-003',
          item_name: 'Ibuprofen Powder',
          category: 'raw_material',
          quantity_on_hand: 400,
          unit_cost: 55,
          total_value: 22000,
          valuation_method: 'WEIGHTED_AVG',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'WIP-001' },
        update: {
          quantity_on_hand: 250,
          unit_cost: 400,
          total_value: 100000,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'WIP-001',
          item_name: 'Paracetamol 500mg - In Progress',
          category: 'wip',
          quantity_on_hand: 250,
          unit_cost: 400,
          total_value: 100000,
          valuation_method: 'FIFO',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'FG-001' },
        update: {
          quantity_on_hand: 1000,
          unit_cost: 580,
          total_value: 580000,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'FG-001',
          item_name: 'Paracetamol 500mg Tablets (Finished)',
          category: 'finished_goods',
          quantity_on_hand: 1000,
          unit_cost: 580,
          total_value: 580000,
          valuation_method: 'FIFO',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'FG-002' },
        update: {
          quantity_on_hand: 500,
          unit_cost: 457.5,
          total_value: 228750,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'FG-002',
          item_name: 'Amoxicillin 250mg Capsules (Finished)',
          category: 'finished_goods',
          quantity_on_hand: 500,
          unit_cost: 457.5,
          total_value: 228750,
          valuation_method: 'FIFO',
          last_updated_by: 'system',
        },
      }),
      prisma.inventoryValuation.upsert({
        where: { item_code: 'FG-003' },
        update: {
          quantity_on_hand: 750,
          unit_cost: 320,
          total_value: 240000,
          last_updated_by: 'system',
        },
        create: {
          item_code: 'FG-003',
          item_name: 'Ibuprofen 400mg Tablets (Finished)',
          category: 'finished_goods',
          quantity_on_hand: 750,
          unit_cost: 320,
          total_value: 240000,
          valuation_method: 'WEIGHTED_AVG',
          last_updated_by: 'system',
        },
      }),
    ]);

    console.log(`✅ Created ${inventoryItems.length} inventory valuation records`);

    // ============ SEED COGS ENTRIES ============
    console.log('Seeding COGS Entries...');

    const cogsEntries = await Promise.all([
      prisma.COGSEntry.upsert({
        where: { period: 'APR-2024' },
        update: {},
        create: {
          period: 'APR-2024',
          direct_materials: 125000,
          direct_labor: 28500,
          manufacturing_overhead: 19000,
          total_cogs: 172500,
          units_produced: 350,
          units_sold: 280,
          cost_per_unit: 492.86,
          materials_percent: 72.46,
          labor_percent: 16.52,
          overhead_percent: 11.01,
          created_by: 'system',
          notes: 'April production and sales cycle completed',
        },
      }),
      prisma.COGSEntry.upsert({
        where: { period: 'MAY-2024' },
        update: {},
        create: {
          period: 'MAY-2024',
          direct_materials: 134500,
          direct_labor: 30200,
          manufacturing_overhead: 20100,
          total_cogs: 184800,
          units_produced: 420,
          units_sold: 350,
          cost_per_unit: 440,
          materials_percent: 72.82,
          labor_percent: 16.35,
          overhead_percent: 10.89,
          created_by: 'system',
          notes: 'May production increased due to customer demand',
        },
      }),
      prisma.COGSEntry.upsert({
        where: { period: 'JUN-2024' },
        update: {},
        create: {
          period: 'JUN-2024',
          direct_materials: 142000,
          direct_labor: 32500,
          manufacturing_overhead: 21500,
          total_cogs: 196000,
          units_produced: 480,
          units_sold: 420,
          cost_per_unit: 408.33,
          materials_percent: 72.45,
          labor_percent: 16.58,
          overhead_percent: 10.97,
          created_by: 'system',
          notes: 'June showed improved cost efficiency',
        },
      }),
      prisma.COGSEntry.upsert({
        where: { period: 'JUL-2024' },
        update: {},
        create: {
          period: 'JUL-2024',
          direct_materials: 138000,
          direct_labor: 31000,
          manufacturing_overhead: 20500,
          total_cogs: 189500,
          units_produced: 450,
          units_sold: 400,
          cost_per_unit: 421.11,
          materials_percent: 72.84,
          labor_percent: 16.36,
          overhead_percent: 10.82,
          created_by: 'system',
          notes: 'July production normalized',
        },
      }),
      prisma.COGSEntry.upsert({
        where: { period: 'AUG-2024' },
        update: {},
        create: {
          period: 'AUG-2024',
          direct_materials: 145000,
          direct_labor: 33000,
          manufacturing_overhead: 22000,
          total_cogs: 200000,
          units_produced: 500,
          units_sold: 450,
          cost_per_unit: 400,
          materials_percent: 72.5,
          labor_percent: 16.5,
          overhead_percent: 11.0,
          created_by: 'system',
          notes: 'August saw peak production efficiency',
        },
      }),
      prisma.COGSEntry.upsert({
        where: { period: 'SEP-2024' },
        update: {},
        create: {
          period: 'SEP-2024',
          direct_materials: 132000,
          direct_labor: 30000,
          manufacturing_overhead: 19500,
          total_cogs: 181500,
          units_produced: 420,
          units_sold: 380,
          cost_per_unit: 432.14,
          materials_percent: 72.68,
          labor_percent: 16.52,
          overhead_percent: 10.74,
          created_by: 'system',
          notes: 'September production levels decreased due to maintenance',
        },
      }),
    ]);

    console.log(`✅ Created ${cogsEntries.length} COGS entries`);

    // ============ SEED COST ALLOCATIONS ============
    console.log('Seeding Cost Allocations...');

    const allocations = await Promise.all([
      prisma.costAllocation.upsert({
        where: { allocation_id: 'ALLOC-001' },
        update: {},
        create: {
          allocation_id: 'ALLOC-001',
          cost_center_id: 'CC-MAINT',
          cost_center_name: 'Maintenance Department',
          cost_type: 'OVERHEAD',
          base_amount: 50000,
          allocation_method: 'PERCENTAGE',
          allocation_percentage: 100,
          allocated_to: JSON.stringify(['BATCH-2024-001', 'BATCH-2024-002']),
          allocation_date: new Date(),
          effective_from: new Date('2024-04-01'),
          effective_to: new Date('2024-09-30'),
          status: 'active',
          created_by: 'system',
          notes: 'Maintenance overhead allocated to production batches',
        },
      }),
      prisma.costAllocation.upsert({
        where: { allocation_id: 'ALLOC-002' },
        update: {},
        create: {
          allocation_id: 'ALLOC-002',
          cost_center_id: 'CC-UTIL',
          cost_center_name: 'Utilities',
          cost_type: 'OVERHEAD',
          base_amount: 25000,
          allocation_method: 'PERCENTAGE',
          allocation_percentage: 100,
          allocated_to: JSON.stringify(['BATCH-2024-001', 'BATCH-2024-002', 'BATCH-2024-003']),
          allocation_date: new Date(),
          effective_from: new Date('2024-04-01'),
          effective_to: null,
          status: 'active',
          created_by: 'system',
          notes: 'Utilities overhead allocation',
        },
      }),
      prisma.costAllocation.upsert({
        where: { allocation_id: 'ALLOC-003' },
        update: {},
        create: {
          allocation_id: 'ALLOC-003',
          cost_center_id: 'CC-QC',
          cost_center_name: 'Quality Control',
          cost_type: 'LABOR',
          base_amount: 15000,
          allocation_method: 'PERCENTAGE',
          allocation_percentage: 100,
          allocated_to: JSON.stringify(['BATCH-2024-001', 'BATCH-2024-004']),
          allocation_date: new Date(),
          effective_from: new Date('2024-04-01'),
          effective_to: null,
          status: 'active',
          created_by: 'system',
          notes: 'QC labor cost allocation',
        },
      }),
    ]);

    console.log(`✅ Created ${allocations.length} cost allocations`);

    // ============ SEED COST VARIANCES ============
    console.log('Seeding Cost Variances...');

    const variances = await Promise.all([
      prisma.costVariance.upsert({
        where: { variance_id: 'VAR-001' },
        update: {},
        create: {
          variance_id: 'VAR-001',
          batch_number: 'BATCH-2024-001',
          product_name: 'Paracetamol 500mg Tablets',
          variance_type: 'MATERIAL',
          standard_cost: 45000,
          actual_cost: 45000,
          variance_amount: 0,
          variance_percentage: 0,
          variance_status: 'FAVORABLE',
          analysis: 'Material costs aligned with standard',
          created_by: 'system',
        },
      }),
      prisma.costVariance.upsert({
        where: { variance_id: 'VAR-002' },
        update: {},
        create: {
          variance_id: 'VAR-002',
          batch_number: 'BATCH-2024-002',
          product_name: 'Amoxicillin 250mg Capsules',
          variance_type: 'LABOR',
          standard_cost: 12000,
          actual_cost: 12500,
          variance_amount: 500,
          variance_percentage: 4.17,
          variance_status: 'UNFAVORABLE',
          analysis: 'Additional labor hours due to quality issues',
          created_by: 'system',
        },
      }),
      prisma.costVariance.upsert({
        where: { variance_id: 'VAR-003' },
        update: {},
        create: {
          variance_id: 'VAR-003',
          batch_number: 'BATCH-2024-004',
          product_name: 'Paracetamol 500mg Tablets',
          variance_type: 'MATERIAL',
          standard_cost: 45000,
          actual_cost: 46500,
          variance_amount: 1500,
          variance_percentage: 3.33,
          variance_status: 'UNFAVORABLE',
          analysis: 'Slight material cost increase due to market rates',
          created_by: 'system',
        },
      }),
      prisma.costVariance.upsert({
        where: { variance_id: 'VAR-004' },
        update: {},
        create: {
          variance_id: 'VAR-004',
          batch_number: 'BATCH-2024-002',
          product_name: 'Amoxicillin 250mg Capsules',
          variance_type: 'OVERHEAD',
          standard_cost: 7500,
          actual_cost: 7200,
          variance_amount: -300,
          variance_percentage: -4.0,
          variance_status: 'FAVORABLE',
          analysis: 'Overhead allocation was lower than expected',
          created_by: 'system',
        },
      }),
      prisma.costVariance.upsert({
        where: { variance_id: 'VAR-005' },
        update: {},
        create: {
          variance_id: 'VAR-005',
          batch_number: 'BATCH-2024-005',
          product_name: 'Cefuroxime 500mg Syrup',
          variance_type: 'MATERIAL',
          standard_cost: 28000,
          actual_cost: 28200,
          variance_amount: 200,
          variance_percentage: 0.71,
          variance_status: 'UNFAVORABLE',
          analysis: 'Minor material cost increase',
          created_by: 'system',
        },
      }),
    ]);

    console.log(`✅ Created ${variances.length} cost variance records`);

    console.log('✅ Manufacturing Finance data seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding manufacturing finance data:', error);
    throw error;
  }
}

export default seedManufacturingFinanceData;
