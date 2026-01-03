import pkg from '@prisma/client';
import { randomUUID } from 'crypto';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedBOMs() {
  try {
    console.log('🔧 Starting BOM Seeding...\n');

    // Get finished goods
    const finishedGoods = await prisma.finishedgood.findMany();
    if (finishedGoods.length === 0) {
      console.log('❌ No finished goods found. Please seed finished goods first.');
      return;
    }

    console.log(`✅ Found ${finishedGoods.length} finished goods`);

    // Get raw materials
    const rawMaterials = await prisma.rawmaterial.findMany();
    if (rawMaterials.length === 0) {
      console.log('❌ No raw materials found. Please seed raw materials first.');
      return;
    }

    console.log(`✅ Found ${rawMaterials.length} raw materials\n`);

    // Clear existing BOMs
    console.log('🗑️  Clearing existing BOM data...');
    await prisma.bomitem.deleteMany({});
    await prisma.bomsubassembly.deleteMany({});
    await prisma.bom.deleteMany({});
    console.log('✅ Cleared existing BOM data\n');

    const createdBOMs = [];

    // Create BOMs for each finished good
    for (let i = 0; i < Math.min(5, finishedGoods.length); i++) {
      const fg = finishedGoods[i];
      
      const bom = await prisma.bom.create({
        data: {
          bom_id: randomUUID(),
          finished_good_id: fg.finished_good_id,
          version: '1.0',
          status: i < 3 ? 'APPROVED' : 'DRAFT',
          created_by: 'admin@d4workspace.com',
          approved_by: i < 3 ? 'admin@d4workspace.com' : null,
          updated_at: new Date(),
        },
      });

      createdBOMs.push(bom);
      console.log(`✅ Created BOM for: ${fg.product_name} (${bom.status})`);

      // Add 3-5 raw materials to each BOM
      const numMaterials = Math.min(5, rawMaterials.length);
      const materialsToUse = rawMaterials.slice(0, numMaterials);

      for (let j = 0; j < materialsToUse.length; j++) {
        const rm = materialsToUse[j];
        
        await prisma.bomitem.create({
          data: {
            bom_item_id: randomUUID(),
            bom_id: bom.bom_id,
            raw_material_id: rm.raw_material_id,
            raw_material_description: rm.description,
            quantity: (j + 1) * 10 + Math.random() * 20, // Random quantity 10-50
            uom: rm.uom,
            unit_cost: rm.unit_cost || 100.00,
            scrap_percent: Math.random() * 5, // 0-5% scrap
          },
        });
      }

      console.log(`   ↳ Added ${materialsToUse.length} materials to BOM`);
    }

    console.log(`\n✅ Successfully created ${createdBOMs.length} BOMs!\n`);

    // Print summary
    console.log('📊 SEEDING SUMMARY:');
    console.log('═'.repeat(50));
    console.log(`Total BOMs Created: ${createdBOMs.length}`);
    console.log('');
    console.log('BOMs by Status:');
    const statusCount = createdBOMs.reduce((acc, bom) => {
      acc[bom.status] = (acc[bom.status] || 0) + 1;
      return acc;
    }, {});
    Object.entries(statusCount).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });
    console.log('═'.repeat(50));
    console.log('\n✨ BOM seeding completed successfully!\n');

  } catch (error) {
    console.error('❌ Error seeding BOMs:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedBOMs()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
