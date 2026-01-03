import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkData() {
  try {
    const equipmentCount = await prisma.equipment.count();
    console.log('Equipment count:', equipmentCount);
    
    if (equipmentCount > 0) {
      const sample = await prisma.equipment.findMany({ take: 2 });
      console.log('Sample equipment:', JSON.stringify(sample, null, 2));
    }
    
    const bomCount = await prisma.bom.count();
    console.log('\nBOM count:', bomCount);
    
    if (bomCount > 0) {
      const sampleBOM = await prisma.bom.findFirst({
        include: { bomitem: true }
      });
      console.log('Sample BOM:', JSON.stringify(sampleBOM, null, 2));
    }
    
    const maintenanceCount = await prisma.equipmentmaintenance.count();
    console.log('\nMaintenance count:', maintenanceCount);
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();
