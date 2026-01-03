import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkBatches() {
  console.log('🔍 Checking batches in database...\n');
  
  const batches = await prisma.productionBatch.findMany({
    select: {
      batch_number: true,
      batch_id: true,
      product_name: true,
      planned_start_date: true,
      planned_end_date: true,
      status: true,
      progress_percentage: true
    },
    orderBy: {
      planned_start_date: 'asc'
    }
  });
  
  console.log(`📦 Total batches in DB: ${batches.length}\n`);
  
  batches.forEach(b => {
    const start = b.planned_start_date.toISOString().slice(0, 10);
    const end = b.planned_end_date.toISOString().slice(0, 10);
    console.log(`${b.batch_number}:`);
    console.log(`  Product: ${b.product_name}`);
    console.log(`  Dates: ${start} to ${end}`);
    console.log(`  Status: ${b.status} (${b.progress_percentage}%)`);
    console.log(`  ID: ${b.batch_id}`);
    console.log('');
  });
  
  await prisma.$disconnect();
}

checkBatches().catch(console.error);
