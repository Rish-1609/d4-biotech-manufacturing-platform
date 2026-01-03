import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearProductionWorkspace() {
  console.log('🗑️  Clearing Production Workspace data...');

  try {
    // Delete in correct order due to foreign key constraints
    await prisma.stageExecutionLog.deleteMany({});
    console.log('✓ Cleared execution logs');

    await prisma.productionDeviation.deleteMany({});
    console.log('✓ Cleared deviations');

    await prisma.productionJobCard.deleteMany({});
    console.log('✓ Cleared job cards');

    await prisma.productionStage.deleteMany({});
    console.log('✓ Cleared stages');

    await prisma.productionRelease.deleteMany({});
    console.log('✓ Cleared releases');

    await prisma.productionBatch.deleteMany({});
    console.log('✓ Cleared batches');

    console.log('✅ Production Workspace data cleared successfully!');
  } catch (error) {
    console.error('❌ Error clearing Production Workspace:', error);
    throw error;
  }
}

// Run the clear function
clearProductionWorkspace()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
