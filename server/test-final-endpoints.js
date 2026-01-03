#!/usr/bin/env node

/**
 * Test Script to Verify All Fixed Endpoints
 * Tests: Training Programs, Payroll Records, QA Batches, etc.
 */

const http = require('http');

const testEndpoints = [
  { path: '/api/auth/login', method: 'POST', data: { email: 'admin@d4mfg.com', password: 'admin123' }, name: 'Auth Login' },
  { path: '/api/employees/training/programs', method: 'GET', name: 'Training Programs' },
  { path: '/api/employees/payroll', method: 'GET', name: 'Payroll Records' },
  { path: '/api/qa/batches', method: 'GET', name: 'QA Batches' },
  { path: '/api/bom', method: 'GET', name: 'BOM Management' },
  { path: '/api/stock/overview', method: 'GET', name: 'Stock Overview' },
];

let token = null;

async function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => { responseData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: responseData });
        }
      });
    });
    
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log('\n📋 TESTING ALL FIXED ENDPOINTS\n');
  console.log('═'.repeat(60));

  for (const endpoint of testEndpoints) {
    try {
      const options = {
        hostname: 'localhost',
        port: 5000,
        path: endpoint.path,
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      };

      let data = null;
      if (endpoint.method === 'POST' && endpoint.data) {
        data = endpoint.data;
      }

      const result = await makeRequest(options, data);

      // Extract token from login response
      if (endpoint.name === 'Auth Login' && result.data.token) {
        token = result.data.token;
      }

      const status = result.status >= 200 && result.status < 300 ? '✅' : '❌';
      console.log(`${status} ${endpoint.name}`);
      console.log(`   Status: ${result.status}`);
      
      if (result.data.success !== undefined) {
        console.log(`   Success: ${result.data.success}`);
      }
      
      if (Array.isArray(result.data.data)) {
        console.log(`   Records: ${result.data.data.length}`);
      } else if (typeof result.data.data === 'object' && result.data.data) {
        console.log(`   Data Keys: ${Object.keys(result.data.data).length}`);
      }

      if (result.status >= 400) {
        console.log(`   Error: ${result.data.error || result.data.message || 'Unknown error'}`);
      }

      console.log('');
    } catch (error) {
      console.log(`❌ ${endpoint.name}`);
      console.log(`   Error: ${error.message}\n`);
    }
  }

  console.log('═'.repeat(60));
  console.log('✅ TEST COMPLETE\n');
}

// Wait for server to be ready
setTimeout(runTests, 500);
