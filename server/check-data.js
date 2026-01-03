import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    const schedules = await prisma.productionSchedule.count();
    const jobs = await prisma.job.count();
    const batches = await prisma.ProductionBatch.count();
    const boms = await prisma.bom.count();

    console.log('\n📊 Data Summary:');
    console.log(`   Schedules: ${schedules}`);
    console.log(`   Jobs: ${jobs}`);
    console.log(`   Batches: ${batches}`);
    console.log(`   BOMs: ${boms}`);

    // Get all jobs to see their structure
    const allJobs = await prisma.job.findMany({
      include: { finished_good: true, production_order: true }
    });

    console.log(`\n📋 Jobs:`);
    allJobs.forEach(job => {
      console.log(`   - ${job.job_number}: ${job.finished_good?.product_name || 'Unknown'}`);
    });

    // Get all batches to see their structure
    const allBatches = await prisma.ProductionBatch.findMany({
      select: { batch_id: true, batch_number: true, product_name: true, product_code: true }
    });

    console.log(`\n📦 Batches:`);
    allBatches.forEach(batch => {
      console.log(`   - ${batch.batch_number}: ${batch.product_name} (${batch.product_code})`);
    });

    // Check BOMs
    const allBoms = await prisma.bom.findMany({
      include: { finishedgood: true }
    });

    console.log(`\n🔗 BOMs:`);
    allBoms.forEach(bom => {
      console.log(`   - BOM ID: ${bom.bom_id}`);
      console.log(`     Finished Good ID: ${bom.finished_good_id}`);
      console.log(`     Finished Good: ${bom.finishedgood?.name || 'Unknown'}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
