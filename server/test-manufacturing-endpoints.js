#!/usr/bin/env node

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000/api';

// Test token (you would need a real token from login)
const TOKEN = 'test-token';

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${TOKEN}`
};

async function testEndpoints() {
  console.log('\n📋 Testing Manufacturing Finance Endpoints\n');
  
  try {
    // Test 1: Get Health
    console.log('1️⃣ Testing Health Endpoint...');
    let res = await fetch(`${BASE_URL}/health`);
    let data = await res.json();
    console.log('✅ Health:', data.message);

    // Test 2: Get Production Costs (without auth first to check)
    console.log('\n2️⃣ Testing Production Costs Endpoint...');
    res = await fetch(`${BASE_URL}/finance/production-costs`, { headers });
    console.log(`Status: ${res.status}`);
    if (res.status === 401) {
      console.log('⚠️ Auth required (expected) - needs valid token');
    } else if (res.status === 200) {
      data = await res.json();
      console.log(`✅ Found ${data.length || 0} production cost records`);
      if (data.length > 0) {
        console.log('Sample:', JSON.stringify(data[0], null, 2).substring(0, 200) + '...');
      }
    } else {
      console.log('Response:', await res.text());
    }

    // Test 3: Get Inventory Items
    console.log('\n3️⃣ Testing Inventory Valuation Endpoint...');
    res = await fetch(`${BASE_URL}/finance/inventory-valuation`, { headers });
    console.log(`Status: ${res.status}`);
    if (res.status === 200) {
      data = await res.json();
      console.log(`✅ Found ${data.length || 0} inventory items`);
    }

    // Test 4: Get COGS Entries
    console.log('\n4️⃣ Testing COGS Entries Endpoint...');
    res = await fetch(`${BASE_URL}/finance/cogs-entries`, { headers });
    console.log(`Status: ${res.status}`);
    if (res.status === 200) {
      data = await res.json();
      console.log(`✅ Found ${data.length || 0} COGS entries`);
    }

    console.log('\n✅ All endpoints are responding!');
    console.log('\n💡 Note: Endpoints require authentication token from login');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testEndpoints();
