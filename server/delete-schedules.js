import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    console.log('\n🗑️ Deleting old production schedules...\n');
    const deleted = await prisma.productionschedule.deleteMany({});
    console.log(`✅ Deleted ${deleted.count} schedules\n`);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
