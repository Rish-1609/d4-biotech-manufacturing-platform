#!/usr/bin/env node

/**
 * Diagnostic Script - Check Frontend & API Issues
 */

const http = require('http');

// Test endpoints with their expected data structures
const testCases = [
  {
    name: 'Login',
    method: 'POST',
    path: '/api/auth/login',
    body: { email: 'admin@d4mfg.com', password: 'admin123' },
  },
  {
    name: 'Production Orders',
    method: 'GET',
    path: '/api/production/orders',
  },
  {
    name: 'Stock Overview',
    method: 'GET',
    path: '/api/stock/overview',
  },
  {
    name: 'Analytics Dashboard Metrics',
    method: 'GET',
    path: '/api/analytics/metrics',
  },
];

let authToken = null;

async function makeRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: JSON.parse(data)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data
          });
        }
      });
    });
    
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runDiagnostics() {
  console.log('\n🔍 FRONTEND & API DIAGNOSTIC REPORT\n');
  console.log('═'.repeat(70));

  for (const test of testCases) {
    try {
      const options = {
        hostname: 'localhost',
        port: 5000,
        path: test.path,
        method: test.method,
        headers: {
          'Content-Type': 'application/json',
          ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        }
      };

      console.log(`\n🧪 ${test.name}`);
      console.log(`   Method: ${test.method} ${test.path}`);

      const result = await makeRequest(options, test.body);

      // Extract token if login
      if (test.name === 'Login' && result.body.token) {
        authToken = result.body.token;
        console.log(`   ✅ Token obtained: ${authToken.substring(0, 20)}...`);
      }

      console.log(`   Status: ${result.status}`);

      if (result.body.success !== undefined) {
        console.log(`   Success: ${result.body.success}`);
      }

      if (result.body.error) {
        console.log(`   ❌ Error: ${result.body.error}`);
      }

      if (result.body.data) {
        if (Array.isArray(result.body.data)) {
          console.log(`   Records: ${result.body.data.length}`);
          if (result.body.data.length > 0) {
            console.log(`   Sample Keys: ${Object.keys(result.body.data[0]).slice(0, 5).join(', ')}`);
          }
        } else if (typeof result.body.data === 'object') {
          console.log(`   Data Keys: ${Object.keys(result.body.data).slice(0, 8).join(', ')}`);
        }
      }

      if (result.status >= 400) {
        console.log(`   ⚠️ Response Issue`);
        console.log(`   Body:`, JSON.stringify(result.body).substring(0, 200));
      }

    } catch (error) {
      console.log(`   ❌ Connection Error: ${error.message}`);
    }
  }

  console.log('\n' + '═'.repeat(70));
  console.log('✅ DIAGNOSTIC COMPLETE\n');
}

// Wait for servers to be ready
setTimeout(runDiagnostics, 1000);
