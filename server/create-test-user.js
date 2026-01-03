import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    console.log('\n👤 Creating Test User...');
    
    const hashedPassword = await bcrypt.hash('Test@1234', 10);
    
    const user = await prisma.user.upsert({
      where: { email: 'testuser@example.com' },
      update: {},
      create: {
        email: 'testuser@example.com',
        password: hashedPassword,
        name: 'Test User',
        role: 'admin'
      }
    });
    
    console.log('✅ User created/exists:');
    console.log('  Email: testuser@example.com');
    console.log('  Password: Test@1234');
    console.log('  Role: admin');
    console.log('  ID:', user.user_id);
    
    return user;
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();
