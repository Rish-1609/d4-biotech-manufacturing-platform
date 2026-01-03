import axios from 'axios';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Test 1: Check database directly
console.log('\n=== Test 1: Database Query ===');
try {
  const movements = await prisma.stockmovement.findMany({
    include: {
      raw_material: true,
      warehouse: true,
    },
  });
  console.log(`✅ Found ${movements.length} stock movements in database`);
  if (movements.length > 0) {
    console.log('First movement:', JSON.stringify(movements[0], null, 2));
  }
} catch (error) {
  console.error('❌ Database error:', error.message);
}

// Test 2: Check API response
console.log('\n=== Test 2: API Response Format ===');
try {
  // First get auth token
  const authRes = await axios.post('http://localhost:5000/api/auth/login', {
    email: 'admin@aagyabiotech.com',
    password: 'Admin@123'
  });
  
  const token = authRes.data.token;
  console.log('✅ Auth token obtained');
  
  // Now call movements API
  const apiRes = await axios.get('http://localhost:5000/api/stock/movements', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  console.log('✅ API response status:', apiRes.status);
  console.log('Response structure keys:', Object.keys(apiRes.data));
  console.log('Response.data structure keys:', Object.keys(apiRes.data.data));
  console.log(`✅ API returns ${apiRes.data.data.length} movements`);
  
  if (apiRes.data.data.length > 0) {
    console.log('First movement from API:', JSON.stringify(apiRes.data.data[0], null, 2).substring(0, 500));
  }
} catch (error) {
  console.error('❌ API error:', error.response?.data || error.message);
}

await prisma.$disconnect();
