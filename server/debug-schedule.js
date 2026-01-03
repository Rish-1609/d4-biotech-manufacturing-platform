import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n📊 DEBUG: Checking database state...\n');

    // Check schedules
    const schedules = await prisma.productionSchedule.findMany({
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

    console.log(`Total Schedules in DB: ${schedules.length}`);
    if (schedules.length > 0) {
      console.log('First schedule:', JSON.stringify(schedules[0], null, 2).substring(0, 500));
    }

    // Check jobs
    const jobs = await prisma.job.findMany();
    console.log(`\nTotal Jobs in DB: ${jobs.length}`);

    // Check batches
    const batches = await prisma.ProductionBatch.findMany();
    console.log(`Total Batches in DB: ${batches.length}`);

    // Check BOMs
    const boms = await prisma.bom.findMany();
    console.log(`Total BOMs in DB: ${boms.length}`);

    // Check BOM items with materials
    const bomItems = await prisma.bomitem.findMany({
      include: { rawmaterial: true }
    });
    console.log(`Total BOM Items in DB: ${bomItems.length}`);
    if (bomItems.length > 0) {
      console.log('First BOM Item:', JSON.stringify(bomItems[0], null, 2).substring(0, 300));
    }

    // Check equipment
    const equipment = await prisma.equipment.findMany();
    console.log(`\nTotal Equipment in DB: ${equipment.length}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
