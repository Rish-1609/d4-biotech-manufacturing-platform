
    import pkg from '@prisma/client';
    const { PrismaClient } = pkg;
    const prisma = new PrismaClient();
    
    async function main() {
      try {
        const users = await prisma.user.findMany({
          select: {
            user_id: true,
            name: true,
            email: true,
            role: true
          }
        });
        console.log('Users found:', JSON.stringify(users, null, 2));
        
        const productionCosts = await prisma.productionCost.findMany({
          take: 3
        });
        console.log('Production Costs:', productionCosts.length, 'records found');
        if (productionCosts.length > 0) {
          console.log('First record:', JSON.stringify(productionCosts[0], null, 2));
        }
      } finally {
        await prisma.$disconnect();
      }
    }
    
    main();
    