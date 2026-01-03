import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  try {
    const batches = await prisma.ProductionBatch.findMany({
      include: { stages: { select: { stage_id: true, stage_number: true, stage_name: true, equipment_used: true } } }
    });

    console.log(`\n📦 Found ${batches.length} batches:\n`);
    
    batches.forEach((batch, idx) => {
      console.log(`${idx + 1}. ${batch.batch_number} - ${batch.product_name}`);
      batch.stages.forEach(stage => {
        console.log(`   - Stage ${stage.stage_number}: ${stage.stage_name} | Equip: ${stage.equipment_used || 'NULL'}`);
      });
      console.log('');
    });

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
