import fetch from 'node-fetch';

async function testAPI() {
  try {
    // Test equipment endpoint
    console.log('Testing equipment endpoint...');
    const response = await fetch('http://localhost:5000/api/equipment', {
      headers: {
        'Authorization': 'Bearer fake-token-for-testing'
      }
    });
    
    console.log('Status:', response.status);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAPI();
