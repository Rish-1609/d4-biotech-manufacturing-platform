import axios from 'axios';

async function testAPI() {
  console.log('🧪 Testing Production Workspace API...\n');
  
  try {
    // First, login to get a token
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@d4workspace.com',
      password: 'admin123'
    });
    
    const token = loginRes.data.token;
    console.log('✅ Login successful, got token\n');
    
    // Now test the batches endpoint
    const batchesRes = await axios.get('http://localhost:5000/api/production-workspace/batches', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log(`✅ Batches API Success: ${batchesRes.data.success}`);
    console.log(`📦 Batch Count: ${batchesRes.data.data?.length || 0}\n`);
    
    if (batchesRes.data.data && batchesRes.data.data.length > 0) {
      console.log('Batch Details:');
      batchesRes.data.data.forEach(b => {
        console.log(`  ${b.batch_number}: ${b.product_name}`);
        console.log(`    Dates: ${b.planned_start_date.slice(0,10)} to ${b.planned_end_date.slice(0,10)}`);
        console.log(`    Status: ${b.status}`);
      });
    } else {
      console.log('❌ No batches returned from API!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
}

testAPI();
