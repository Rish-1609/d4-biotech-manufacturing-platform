import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('🗑️  Cleaning up production data...\n');

    // Delete in order to avoid foreign key constraints
    await prisma.stageExecutionLog.deleteMany({});
    console.log('✅ Deleted stage execution logs');

    await prisma.productionDeviation.deleteMany({});
    console.log('✅ Deleted production deviations');

    await prisma.productionJobCard.deleteMany({});
    console.log('✅ Deleted production job cards');

    await prisma.productionStage.deleteMany({});
    console.log('✅ Deleted production stages');

    await prisma.ProductionBatch.deleteMany({});
    console.log('✅ Deleted production batches');

    console.log('\n✨ Cleanup complete! Ready for fresh seeding.');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
