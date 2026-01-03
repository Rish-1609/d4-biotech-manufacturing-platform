import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateBatchDates() {
  console.log('📅 Updating batch dates to December 2025...');
  
  const batches = [
    { 
      batch_number: 'BTH-2024-001', 
      planned_start_date: new Date('2025-12-10'), 
      planned_end_date: new Date('2025-12-19'), 
      actual_start_date: new Date('2025-12-10') 
    },
    { 
      batch_number: 'BTH-2024-002', 
      planned_start_date: new Date('2025-12-12'), 
      planned_end_date: new Date('2025-12-18') 
    },
    { 
      batch_number: 'BTH-2024-003', 
      planned_start_date: new Date('2025-12-08'), 
      planned_end_date: new Date('2025-12-16'), 
      actual_start_date: new Date('2025-12-08'), 
      actual_end_date: new Date('2025-12-16') 
    },
    { 
      batch_number: 'BTH-2024-004', 
      planned_start_date: new Date('2025-12-14'), 
      planned_end_date: new Date('2025-12-20'), 
      actual_start_date: new Date('2025-12-14') 
    },
    { 
      batch_number: 'BTH-2024-005', 
      planned_start_date: new Date('2025-12-16'), 
      planned_end_date: new Date('2025-12-23') 
    }
  ];
  
  let updated = 0;
  for (const batch of batches) {
    const result = await prisma.productionBatch.updateMany({
      where: { batch_number: batch.batch_number },
      data: batch
    });
    updated += result.count;
    if (result.count > 0) {
      console.log(`✅ Updated ${batch.batch_number}`);
    }
  }
  
  console.log(`\n✅ Updated ${updated} batches with December 2025 dates`);
  
  await prisma.$disconnect();
}

updateBatchDates().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
