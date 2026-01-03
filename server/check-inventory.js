import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function checkData() {
  try {
    const items = await prisma.stock.count();
    const moves = await prisma.stockmovement.count();
    const rawMaterials = await prisma.rawmaterial.count();
    
    console.log('=== Database Status ===');
    console.log('Stock items:', items);
    console.log('Stock movements:', moves);
    console.log('Raw materials:', rawMaterials);
  } catch (e) {
    console.log('Error:', e.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();
