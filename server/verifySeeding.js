import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifySeed() {
  try {
    console.log('\n🔍 VERIFYING SEEDED DATA\n');

    const counts = {
      users: await prisma.user.count(),
      employees: await prisma.employee.count(),
      suppliers: await prisma.supplier.count(),
      customers: await prisma.customer.count(),
      rawMaterials: await prisma.rawmaterial.count(),
      finishedGoods: await prisma.finishedgood.count(),
      stock: await prisma.stock.count(),
      equipment: await prisma.equipment.count(),
      productionOrders: await prisma.productionorder.count(),
      qcMaterials: await prisma.QCMaterial.count(),
      qcTests: await prisma.QCTestConfiguration.count(),
      qaTasks: await prisma.QATask.count(),
      boms: await prisma.bom.count(),
      bomItems: await prisma.bomitem.count(),
      rfqs: await prisma.rfq.count(),
      invoices: await prisma.invoice.count(),
      capaRecords: await prisma.CAPARecord.count()
    };

    console.log('📊 DATABASE RECORD COUNTS:');
    console.log('─'.repeat(50));
    console.log(`🔐 Users: ${counts.users}`);
    console.log(`👥 Employees: ${counts.employees}`);
    console.log(`🏢 Suppliers: ${counts.suppliers}`);
    console.log(`👔 Customers: ${counts.customers}`);
    console.log(`📦 Raw Materials: ${counts.rawMaterials}`);
    console.log(`📦 Finished Goods: ${counts.finishedGoods}`);
    console.log(`📊 Stock Items: ${counts.stock}`);
    console.log(`⚙️ Equipment: ${counts.equipment}`);
    console.log(`📋 Production Orders: ${counts.productionOrders}`);
    console.log(`🧪 QC Materials: ${counts.qcMaterials}`);
    console.log(`🧪 QC Tests: ${counts.qcTests}`);
    console.log(`✅ QA Tasks: ${counts.qaTasks}`);
    console.log(`📐 BOMs: ${counts.boms}`);
    console.log(`📐 BOM Items: ${counts.bomItems}`);
    console.log(`📋 RFQs: ${counts.rfqs}`);
    console.log(`💳 Invoices: ${counts.invoices}`);
    console.log(`⚖️ CAPA Records: ${counts.capaRecords}`);
    console.log('─'.repeat(50));

    const totalRecords = Object.values(counts).reduce((a, b) => a + b, 0);
    console.log(`✅ TOTAL RECORDS: ${totalRecords}\n`);

    // Sample some data
    console.log('📋 SAMPLE PRODUCTION ORDERS:');
    const orders = await prisma.productionorder.findMany({ take: 2 });
    console.log(JSON.stringify(orders, null, 2));

    console.log('\n✅ SAMPLE QA TASKS:');
    const tasks = await prisma.QATask.findMany({ take: 2 });
    console.log(JSON.stringify(tasks, null, 2));

    console.log('\n✅ SAMPLE STOCK:');
    const stocks = await prisma.stock.findMany({ take: 2 });
    console.log(JSON.stringify(stocks, null, 2));

    console.log('\n✅ SEEDING VERIFICATION COMPLETE!\n');

  } catch (error) {
    console.error('❌ Verification failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifySeed();
