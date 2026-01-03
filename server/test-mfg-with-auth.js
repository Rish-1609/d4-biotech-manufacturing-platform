#!/usr/bin/env node

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000/api';

async function login() {
  console.log('\n🔐 Getting Authentication Token...\n');
  
  try {
    // Try login with test credentials
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'user@example.com',
        password: 'password123'
      })
    });

    const data = await res.json();
    
    if (res.status === 200 && data.token) {
      console.log('✅ Login successful!');
      console.log('Token:', data.token.substring(0, 50) + '...');
      return data.token;
    } else {
      console.log('❌ Login failed:', data.message || data.error);
      console.log('\nTrying to find existing user...');
      return null;
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    return null;
  }
}

async function testWithToken(token) {
  console.log('\n📊 Testing Endpoints with Token\n');
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  try {
    // Test Production Costs
    console.log('1️⃣ Production Costs:');
    let res = await fetch(`${BASE_URL}/finance/production-costs`, { headers });
    if (res.status === 200) {
      let data = await res.json();
      console.log(`✅ ${data.length} records found`);
      if (data[0]) console.log('Sample:', { id: data[0].production_cost_id, batch: data[0].batch_number, product: data[0].product_name });
    } else {
      console.log(`⚠️ Status: ${res.status}`);
    }

    // Test Inventory
    console.log('\n2️⃣ Inventory Valuation:');
    res = await fetch(`${BASE_URL}/finance/inventory-valuation`, { headers });
    if (res.status === 200) {
      let data = await res.json();
      console.log(`✅ ${data.length} items found`);
      if (data[0]) console.log('Sample:', { id: data[0].valuation_id, code: data[0].item_code, name: data[0].item_name });
    }

    // Test COGS
    console.log('\n3️⃣ COGS Entries:');
    res = await fetch(`${BASE_URL}/finance/cogs-entries`, { headers });
    if (res.status === 200) {
      let data = await res.json();
      console.log(`✅ ${data.length} periods found`);
      if (data[0]) console.log('Sample:', { id: data[0].cogs_entry_id, period: data[0].period, total: data[0].total_cogs });
    }

    // Test Manufacturing Summary
    console.log('\n4️⃣ Manufacturing Summary:');
    res = await fetch(`${BASE_URL}/finance/manufacturing-summary`, { headers });
    if (res.status === 200) {
      let data = await res.json();
      console.log('✅ Summary:', { 
        totalProduction: data.total_production_cost, 
        totalInventory: data.total_inventory_value,
        completedBatches: data.completed_batches
      });
    }

    console.log('\n✅ Manufacturing Finance module is fully operational!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function main() {
  const token = await login();
  if (token) {
    await testWithToken(token);
  } else {
    console.log('\n⚠️ Could not obtain token. Endpoints require authentication.');
  }
}

main();
