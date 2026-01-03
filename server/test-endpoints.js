import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

let authToken = '';

async function getToken() {
  try {
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@d4mfg.com',
      password: 'admin123'
    });
    authToken = response.data.token;
    console.log('✅ Got auth token');
    return authToken;
  } catch (error) {
    console.error('❌ Failed to get token:', error.response?.data || error.message);
    process.exit(1);
  }
}

async function testEndpoint(name, method, url, data = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    };
    if (data) config.data = data;
    
    const response = await axios(config);
    const dataCount = Array.isArray(response.data) ? response.data.length : 
                     (response.data?.data && Array.isArray(response.data.data)) ? response.data.data.length : 
                     '(object)';
    console.log(`✅ ${name}: ${dataCount} records`);
    return true;
  } catch (error) {
    console.error(`❌ ${name}: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    return false;
  }
}

async function runTests() {
  console.log('\n🧪 TESTING ALL ENDPOINTS\n');
  
  await getToken();
  
  const tests = [
    ['BOM Management', 'GET', '/production/bom'],
    ['QA Batch Release', 'GET', '/qa-batch-release'],
    ['Training Programs', 'GET', '/employees/training/programs'],
    ['Performance Reviews', 'GET', '/employees/performance'],
    ['Payroll Records', 'GET', '/employees/payroll'],
    ['Stock Overview', 'GET', '/stock/overview'],
    ['Stock Movements', 'GET', '/stock/movements'],
    ['Production Orders', 'GET', '/production/orders'],
    ['Employees', 'GET', '/employees'],
    ['Suppliers', 'GET', '/suppliers'],
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const [name, method, url] of tests) {
    const result = await testEndpoint(name, method, url);
    if (result) passed++;
    else failed++;
  }
  
  console.log(`\n${'='.repeat(50)}`);
  console.log(`📊 Results: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(50));
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
