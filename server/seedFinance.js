import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedFinanceData() {
  console.log('Seeding Finance Data...');

  try {
    // Seed Chart of Accounts
    const accounts = await Promise.all([
      prisma.chartOfAccount.upsert({
        where: { account_code: '1000' },
        update: {},
        create: {
          account_code: '1000',
          account_name: 'Cash',
          account_type: 'Asset',
          category: 'Current Asset',
          normal_balance: 'Debit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '1100' },
        update: {},
        create: {
          account_code: '1100',
          account_name: 'Accounts Receivable',
          account_type: 'Asset',
          category: 'Current Asset',
          normal_balance: 'Debit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '1200' },
        update: {},
        create: {
          account_code: '1200',
          account_name: 'Inventory',
          account_type: 'Asset',
          category: 'Current Asset',
          normal_balance: 'Debit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '2000' },
        update: {},
        create: {
          account_code: '2000',
          account_name: 'Accounts Payable',
          account_type: 'Liability',
          category: 'Current Liability',
          normal_balance: 'Credit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '3000' },
        update: {},
        create: {
          account_code: '3000',
          account_name: 'Capital Stock',
          account_type: 'Equity',
          category: 'Equity',
          normal_balance: 'Credit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '4000' },
        update: {},
        create: {
          account_code: '4000',
          account_name: 'Sales Revenue',
          account_type: 'Revenue',
          category: 'Revenue',
          normal_balance: 'Credit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '5000' },
        update: {},
        create: {
          account_code: '5000',
          account_name: 'Cost of Goods Sold',
          account_type: 'Expense',
          category: 'COGS',
          normal_balance: 'Debit',
          status: 'Active',
        },
      }),
      prisma.chartOfAccount.upsert({
        where: { account_code: '6000' },
        update: {},
        create: {
          account_code: '6000',
          account_name: 'Operating Expenses',
          account_type: 'Expense',
          category: 'Operating',
          normal_balance: 'Debit',
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${accounts.length} Chart of Accounts`);

    // Seed Cost Centers
    const costCenters = await Promise.all([
      prisma.costCenter.upsert({
        where: { code: 'CC001' },
        update: {},
        create: {
          code: 'CC001',
          name: 'Plant Operations',
          type: 'production',
          manager_name: 'Rajesh Kumar',
          budget_amount: 5000000,
          status: 'Active',
        },
      }),
      prisma.costCenter.upsert({
        where: { code: 'CC002' },
        update: {},
        create: {
          code: 'CC002',
          name: 'Production Line 1',
          type: 'production',
          manager_name: 'Priya Singh',
          budget_amount: 2000000,
          status: 'Active',
        },
      }),
      prisma.costCenter.upsert({
        where: { code: 'CC003' },
        update: {},
        create: {
          code: 'CC003',
          name: 'QC Department',
          type: 'quality',
          manager_name: 'Amit Patel',
          budget_amount: 1500000,
          status: 'Active',
        },
      }),
      prisma.costCenter.upsert({
        where: { code: 'CC004' },
        update: {},
        create: {
          code: 'CC004',
          name: 'Warehouse',
          type: 'logistics',
          manager_name: 'Vikram Desai',
          budget_amount: 800000,
          status: 'Active',
        },
      }),
      prisma.costCenter.upsert({
        where: { code: 'CC005' },
        update: {},
        create: {
          code: 'CC005',
          name: 'R&D',
          type: 'support',
          manager_name: 'Dr. Anil Sharma',
          budget_amount: 1200000,
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${costCenters.length} Cost Centers`);

    // Seed Profit Centers
    const profitCenters = await Promise.all([
      prisma.profitCenter.upsert({
        where: { code: 'PC001' },
        update: {},
        create: {
          code: 'PC001',
          name: 'Pharmaceutical Division',
          type: 'division',
          manager_name: 'Suresh Verma',
          revenue_target: 50000000,
          status: 'Active',
        },
      }),
      prisma.profitCenter.upsert({
        where: { code: 'PC002' },
        update: {},
        create: {
          code: 'PC002',
          name: 'API Products',
          type: 'product_line',
          manager_name: 'Neha Gupta',
          revenue_target: 25000000,
          status: 'Active',
        },
      }),
      prisma.profitCenter.upsert({
        where: { code: 'PC003' },
        update: {},
        create: {
          code: 'PC003',
          name: 'Formulations',
          type: 'product_line',
          manager_name: 'Ravi Patel',
          revenue_target: 25000000,
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${profitCenters.length} Profit Centers`);

    // Seed Tax Codes
    const taxCodes = await Promise.all([
      prisma.taxCode.upsert({
        where: { code: 'EXEMPT' },
        update: {},
        create: {
          code: 'EXEMPT',
          name: 'Tax Exempt',
          rate: 0,
          type: 'exempt',
          status: 'Active',
        },
      }),
      prisma.taxCode.upsert({
        where: { code: 'GST5' },
        update: {},
        create: {
          code: 'GST5',
          name: 'GST @ 5%',
          rate: 5,
          type: 'gst',
          status: 'Active',
        },
      }),
      prisma.taxCode.upsert({
        where: { code: 'GST12' },
        update: {},
        create: {
          code: 'GST12',
          name: 'GST @ 12%',
          rate: 12,
          type: 'gst',
          status: 'Active',
        },
      }),
      prisma.taxCode.upsert({
        where: { code: 'GST18' },
        update: {},
        create: {
          code: 'GST18',
          name: 'GST @ 18%',
          rate: 18,
          type: 'gst',
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${taxCodes.length} Tax Codes`);

    // Seed Payment Terms
    const paymentTerms = await Promise.all([
      prisma.paymentTerm.upsert({
        where: { code: 'COD' },
        update: {},
        create: {
          code: 'COD',
          name: 'Cash On Delivery',
          due_days: 0,
          discount_days: null,
          discount_percent: 0,
          status: 'Active',
        },
      }),
      prisma.paymentTerm.upsert({
        where: { code: 'NET30' },
        update: {},
        create: {
          code: 'NET30',
          name: 'Net 30 Days',
          due_days: 30,
          discount_days: null,
          discount_percent: 0,
          status: 'Active',
        },
      }),
      prisma.paymentTerm.upsert({
        where: { code: 'NET60' },
        update: {},
        create: {
          code: 'NET60',
          name: 'Net 60 Days',
          due_days: 60,
          discount_days: null,
          discount_percent: 0,
          status: 'Active',
        },
      }),
      prisma.paymentTerm.upsert({
        where: { code: '2NET10' },
        update: {},
        create: {
          code: '2NET10',
          name: '2/10 Net 30',
          due_days: 30,
          discount_days: 10,
          discount_percent: 2,
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${paymentTerms.length} Payment Terms`);

    // Seed Fiscal Calendar
    const calendar = await prisma.fiscalCalendar.upsert({
      where: { name: 'FY 2024-25' },
      update: {},
      create: {
        name: 'FY 2024-25',
        fiscal_year: 'FY 2024-25',
        start_date: new Date('2024-04-01'),
        end_date: new Date('2025-03-31'),
        status: 'Active',
      },
    });

    // Create fiscal periods
    const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const startDate = new Date('2024-04-01');

    for (let i = 0; i < 12; i++) {
      const periodStart = new Date(2024, 3 + i, 1);
      const periodEnd = new Date(2024, 4 + i, 0);

      if (i >= 9) {
        periodStart.setFullYear(2025);
        periodEnd.setFullYear(2025);
      }

      await prisma.fiscalPeriod.create({
        data: {
          fiscal_calendar_id: calendar.fiscal_calendar_id,
          period_number: i + 1,
          period_name: `${months[i]}-${periodStart.getFullYear().toString().slice(-2)}`,
          start_date: periodStart,
          end_date: periodEnd,
          status: 'open',
        },
      });
    }

    console.log(`✓ Created Fiscal Calendar with 12 periods`);

    // Seed BOM Costing
    const bomCosts = await Promise.all([
      prisma.billOfMaterialCost.upsert({
        where: { bom_code: 'BOM001' },
        update: {},
        create: {
          bom_code: 'BOM001',
          product_name: 'Paracetamol 500mg Tablets',
          material_cost: 5.5,
          labor_cost: 2.0,
          overhead_cost: 1.5,
          total_cost: 9.0,
          status: 'Active',
        },
      }),
      prisma.billOfMaterialCost.upsert({
        where: { bom_code: 'BOM002' },
        update: {},
        create: {
          bom_code: 'BOM002',
          product_name: 'Amoxicillin 500mg Capsules',
          material_cost: 12.0,
          labor_cost: 3.5,
          overhead_cost: 2.5,
          total_cost: 18.0,
          status: 'Active',
        },
      }),
      prisma.billOfMaterialCost.upsert({
        where: { bom_code: 'BOM003' },
        update: {},
        create: {
          bom_code: 'BOM003',
          product_name: 'Vitamin C 500mg Effervescent',
          material_cost: 8.0,
          labor_cost: 2.5,
          overhead_cost: 1.8,
          total_cost: 12.3,
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${bomCosts.length} BOM Costing records`);

    // Seed Batch Costing
    const batchCosts = await Promise.all([
      prisma.productionBatchCost.upsert({
        where: { batch_number: 'BATCH001' },
        update: {},
        create: {
          batch_number: 'BATCH001',
          product_name: 'Paracetamol 500mg Tablets',
          planned_qty: 10000,
          actual_qty: 9950,
          standard_cost: 90000,
          actual_cost: 89550,
          variance: -450,
          status: 'planned',
        },
      }),
      prisma.productionBatchCost.upsert({
        where: { batch_number: 'BATCH002' },
        update: {},
        create: {
          batch_number: 'BATCH002',
          product_name: 'Amoxicillin 500mg Capsules',
          planned_qty: 5000,
          actual_qty: 5000,
          standard_cost: 90000,
          actual_cost: 92000,
          variance: 2000,
          status: 'planned',
        },
      }),
      prisma.productionBatchCost.upsert({
        where: { batch_number: 'BATCH003' },
        update: {},
        create: {
          batch_number: 'BATCH003',
          product_name: 'Vitamin C 500mg Effervescent',
          planned_qty: 15000,
          actual_qty: 14900,
          standard_cost: 184500,
          actual_cost: 183270,
          variance: -1230,
          status: 'planned',
        },
      }),
      prisma.productionBatchCost.upsert({
        where: { batch_number: 'BATCH004' },
        update: {},
        create: {
          batch_number: 'BATCH004',
          product_name: 'Paracetamol 500mg Tablets',
          planned_qty: 8000,
          actual_qty: 8000,
          standard_cost: 72000,
          actual_cost: 73200,
          variance: 1200,
          status: 'planned',
        },
      }),
      prisma.productionBatchCost.upsert({
        where: { batch_number: 'BATCH005' },
        update: {},
        create: {
          batch_number: 'BATCH005',
          product_name: 'Vitamin C 500mg Effervescent',
          planned_qty: 12000,
          actual_qty: 11850,
          standard_cost: 147600,
          actual_cost: 145905,
          variance: -1695,
          status: 'planned',
        },
      }),
    ]);

    console.log(`✓ Created ${batchCosts.length} Production Batch Costing records`);

    // Seed Vendors
    const vendors = await Promise.all([
      prisma.vendor.upsert({
        where: { code: 'VEN001' },
        update: {},
        create: {
          code: 'VEN001',
          name: 'Pharma Supplies Ltd',
          email: 'info@pharmasupplies.com',
          phone: '+91-98765-43210',
          tax_id: 'GST12ABCDE1234K1',
          credit_limit: 500000,
          status: 'Active',
        },
      }),
      prisma.vendor.upsert({
        where: { code: 'VEN002' },
        update: {},
        create: {
          code: 'VEN002',
          name: 'Global Chemicals Inc',
          email: 'sales@globalchem.com',
          phone: '+1-800-123-4567',
          tax_id: 'USD98765432',
          credit_limit: 750000,
          status: 'Active',
        },
      }),
      prisma.vendor.upsert({
        where: { code: 'VEN003' },
        update: {},
        create: {
          code: 'VEN003',
          name: 'Local Packaging Co',
          email: 'contact@localpack.com',
          phone: '+91-22-9876-5432',
          tax_id: 'GST27XYZAB9876M1',
          credit_limit: 300000,
          status: 'Active',
        },
      }),
    ]);

    console.log(`✓ Created ${vendors.length} Vendors`);

    console.log('✅ Finance data seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding finance data:', error);
    throw error;
  }
}

seedFinanceData()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
