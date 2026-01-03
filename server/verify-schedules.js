import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    const schedules = await prisma.productionschedule.findMany({
      include: {
        equipment: { select: { equipment_name: true } },
        job: { select: { job_number: true } }
      }
    });

    console.log(`\n✅ Found ${schedules.length} schedules in database\n`);
    schedules.forEach((s, i) => {
      console.log(`${i + 1}. ${s.schedule_id}`);
      console.log(`   Equipment: ${s.equipment?.equipment_name}`);
      console.log(`   Job: ${s.job?.job_number}`);
      console.log(`   Date: ${new Date(s.scheduled_date).toDateString()}`);
      console.log(`   Time: ${s.time_from} - ${s.time_to}`);
      console.log(`   Qty: ${s.production_planned_qty}`);
      console.log(`   Status: ${s.status}\n`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
