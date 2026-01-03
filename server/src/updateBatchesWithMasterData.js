import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateBatchesWithBOMAndEquipment() {
  try {
    console.log('🔄 Updating Production Batches with BOM and Equipment References...\n');

    // Get all batches
    const batches = await prisma.productionBatch.findMany({
      include: {
        stages: true
      }
    });

    console.log(`✅ Found ${batches.length} batches to update\n`);

    // Get available BOMs
    const boms = await prisma.bom.findMany({
      where: {
        status: 'APPROVED'
      },
      include: {
        finishedgood: true,
        bomitem: {
          include: {
            rawmaterial: true
          }
        }
      }
    });

    console.log(`✅ Found ${boms.length} approved BOMs`);

    // Get available equipment
    const equipment = await prisma.equipment.findMany({
      where: {
        status: {
          in: ['AVAILABLE', 'RUNNING']
        }
      }
    });

    console.log(`✅ Found ${equipment.length} available equipment\n`);

    let updatedBatches = 0;
    let updatedStages = 0;

    for (const batch of batches) {
      // Try to match batch with a BOM
      const matchingBOM = boms.find(bom => 
        bom.finishedgood.product_name.toLowerCase().includes(batch.product_name.toLowerCase()) ||
        batch.product_name.toLowerCase().includes(bom.finishedgood.product_name.toLowerCase())
      );

      if (matchingBOM) {
        console.log(`📋 Matched batch ${batch.batch_number} with BOM for ${matchingBOM.finishedgood.product_name}`);
        
        // Store BOM reference in notes field (since we don't have a direct FK)
        const bomInfo = `BOM_ID:${matchingBOM.bom_id}|VERSION:${matchingBOM.version}`;
        const existingNotes = batch.notes || '';
        const updatedNotes = existingNotes.includes('BOM_ID:') 
          ? existingNotes 
          : `${existingNotes}\n${bomInfo}`;

        await prisma.productionBatch.update({
          where: { batch_id: batch.batch_id },
          data: {
            notes: updatedNotes
          }
        });

        updatedBatches++;
      }

      // Assign equipment to stages
      for (const stage of batch.stages) {
        if (!stage.equipment_used && equipment.length > 0) {
          // Assign equipment based on stage type
          let assignedEquipment = null;

          if (stage.stage_name.toLowerCase().includes('dispensing') || stage.stage_name.toLowerCase().includes('weighing')) {
            assignedEquipment = equipment.find(e => e.type === 'MIXER' || e.type === 'GRANULATOR');
          } else if (stage.stage_name.toLowerCase().includes('compression') || stage.stage_name.toLowerCase().includes('tablet')) {
            assignedEquipment = equipment.find(e => e.type === 'TABLET PRESS');
          } else if (stage.stage_name.toLowerCase().includes('coating')) {
            assignedEquipment = equipment.find(e => e.type === 'COATING MACHINE');
          } else if (stage.stage_name.toLowerCase().includes('drying')) {
            assignedEquipment = equipment.find(e => e.type === 'DRYER');
          } else if (stage.stage_name.toLowerCase().includes('packaging')) {
            assignedEquipment = equipment.find(e => e.type === 'PACKAGING MACHINE');
          }

          // Fallback to any available equipment
          if (!assignedEquipment && equipment.length > 0) {
            assignedEquipment = equipment[Math.floor(Math.random() * equipment.length)];
          }

          if (assignedEquipment) {
            await prisma.productionStage.update({
              where: { stage_id: stage.stage_id },
              data: {
                equipment_used: `${assignedEquipment.equipment_name} (${assignedEquipment.equipment_code})`
              }
            });

            console.log(`  ⚙️  Assigned ${assignedEquipment.equipment_code} to stage: ${stage.stage_name}`);
            updatedStages++;
          }
        }
      }
    }

    console.log('\n📊 UPDATE SUMMARY:');
    console.log('═'.repeat(50));
    console.log(`Batches updated with BOM references: ${updatedBatches}`);
    console.log(`Stages updated with equipment: ${updatedStages}`);
    console.log('═'.repeat(50));
    console.log('\n✨ Update completed successfully!\n');

  } catch (error) {
    console.error('❌ Error updating batches:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

updateBatchesWithBOMAndEquipment()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
