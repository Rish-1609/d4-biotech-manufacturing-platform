import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Quick check to see if data exists
const checkData = async () => {
  const movements = await prisma.stockmovement.findMany({
    include: { raw_material: true },
    take: 3,
  });

  console.log('Stock Movements in DB:', JSON.stringify(movements, null, 2));
  await prisma.$disconnect();
};

checkData().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
