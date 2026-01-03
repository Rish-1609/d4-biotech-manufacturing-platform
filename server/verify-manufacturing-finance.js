import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verify() {
  try {
    const prodCount = await prisma.productionCost.count();
    const invCount = await prisma.inventoryValuation.count();
    const cogsCount = await prisma.cogsEntry.count();
    const allocCount = await prisma.costAllocation.count();
    const varCount = await prisma.costVariance.count();

    console.log('\n✅ Manufacturing Finance Data Verification:');
    console.log(`   ProductionCost: ${prodCount} records`);
    console.log(`   InventoryValuation: ${invCount} records`);
    console.log(`   COGSEntry: ${cogsCount} records`);
    console.log(`   CostAllocation: ${allocCount} records`);
    console.log(`   CostVariance: ${varCount} records`);
    console.log(`\n   Total: ${prodCount + invCount + cogsCount + allocCount + varCount} records\n`);

    if (prodCount === 0) {
      console.log('⚠️  No data found. Running incremental seed...\n');
      const seedMfg = (await import('./seedManufacturingFinance.js')).default;
      await seedMfg(prisma);
      console.log('\n✅ Seeding complete!');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
