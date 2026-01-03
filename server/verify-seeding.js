import pkg from '@prisma/client';
import seedData from './seedManufacturingFinance.js';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function verify() {
  try {
    console.log('\n🔍 Checking manufacturing finance data...');
    
    // Try to seed directly
    await seedData(prisma);
    console.log('\n✅ Manufacturing Finance data seeded successfully!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verify();
