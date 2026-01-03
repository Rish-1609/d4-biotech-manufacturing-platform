import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    const batch = await prisma.ProductionBatch.findUnique({
      where: { batch_number: 'BTH-2025-001' },
      include: { stages: true }
    });

    if (batch) {
      console.log('\n✅ Batch BTH-2025-001 found');
      console.log(`   Product: ${batch.product_name}`);
      console.log(`   Stages: ${batch.stages.length}`);
      console.log('\n📋 Stage Equipment Details:');
      batch.stages.forEach((stage, idx) => {
        console.log(`   Stage ${idx + 1}: ${stage.stage_name}`);
        console.log(`      Equipment Used: ${stage.equipment_used || 'None'}`);
      });
    } else {
      console.log('❌ Batch not found');
    }

    // Also check a schedule
    const schedule = await prisma.productionSchedule.findFirst({
      include: {
        equipment: true,
        job: {
          include: {
            finished_good: true,
            production_order: true
          }
        }
      }
    });

    if (schedule) {
      console.log('\n✅ Schedule found');
      console.log(`   Order: ${schedule.job?.production_order?.order_number}`);
      console.log(`   Equipment: ${schedule.equipment?.equipment_name}`);
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
