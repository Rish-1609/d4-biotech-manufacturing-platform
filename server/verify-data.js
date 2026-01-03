import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    // Find a schedule with a job
    const schedule = await prisma.productionSchedule.findFirst({
      include: {
        equipment: true,
        job: {
          include: {
            production_order: true,
            finished_good: true
          }
        }
      }
    });

    if (!schedule) {
      console.log('❌ No schedules found');
      await prisma.$disconnect();
      return;
    }

    console.log('\n✅ Schedule found:');
    console.log(`   Order: ${schedule.job?.production_order?.order_number || 'N/A'}`);
    console.log(`   Product: ${schedule.job?.finished_good?.product_name || 'N/A'}`);
    console.log(`   Equipment: ${schedule.equipment?.equipment_name || 'N/A'}`);
    console.log(`   Qty: ${schedule.production_planned_qty}`);

    // Now find the batch for this job
    if (schedule.job?.finished_good_id) {
      const batch = await prisma.ProductionBatch.findFirst({
        where: {
          OR: [
            { product_code: schedule.job.finished_good?.sku },
            { product_name: schedule.job.finished_good?.product_name }
          ]
        },
        include: {
          stages: true
        }
      });

      if (batch) {
        console.log(`\n📦 Batch: ${batch.batch_number}`);
        console.log(`   Product: ${batch.product_name}`);
        console.log(`   Status: ${batch.status}`);

        // Extract BOM
        if (batch.notes && batch.notes.includes('BOM_ID:')) {
          const bomMatch = batch.notes.match(/BOM_ID:([a-f0-9-]+)/);
          if (bomMatch && bomMatch[1]) {
            const bom = await prisma.bom.findUnique({
              where: { bom_id: bomMatch[1] },
              include: {
                bomitem: {
                  include: {
                    rawmaterial: true
                  }
                }
              }
            });

            if (bom && bom.bomitem) {
              console.log(`\n📋 Raw Materials (from BOM):`);
              bom.bomitem.forEach((item) => {
                const total = (schedule.production_planned_qty || 0) * item.quantity;
                console.log(`   - ${item.rawmaterial.material_name}`);
                console.log(`     Qty/Unit: ${item.quantity}, Total for batch: ${total} ${item.rawmaterial.uom || 'units'}`);
              });
            }
          }
        }

        console.log(`\n🛠️  Equipment used in batch stages:`);
        batch.stages.forEach(stage => {
          console.log(`   - ${stage.stage_name}: ${stage.equipment_used || 'None'}`);
        });
      }
    }

    console.log('\n✨ Data structure is ready for Job Scheduling display!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
