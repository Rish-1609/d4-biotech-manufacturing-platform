/**
 * Debug script to test authentication flow
 * Run this in browser console to diagnose auth issues
 */

async function testLogin() {
  console.log('🔍 Testing Login Flow...\n');
  
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  console.log('✓ API URL:', apiUrl);
  
  const credentials = {
    email: 'admin@d4mfg.com',
    password: 'admin123'
  };
  
  console.log('✓ Credentials:', credentials);
  console.log('\n📡 Sending request...\n');
  
  try {
    const response = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });
    
    console.log('✓ Response Status:', response.status);
    console.log('✓ Response Headers:', Object.fromEntries(response.headers.entries()));
    
    const data = await response.json();
    console.log('\n✓ Response Data:', data);
    
    if (response.ok) {
      console.log('\n✅ LOGIN SUCCESSFUL!');
      console.log('   Token:', data.token?.substring(0, 20) + '...');
      console.log('   User:', data.user);
      
      // Store token
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      console.log('\n✓ Stored in localStorage');
    } else {
      console.log('\n❌ LOGIN FAILED!');
      console.log('   Error:', data.error);
    }
  } catch (error) {
    console.error('\n❌ REQUEST ERROR:', error);
  }
}

// Make available globally
(window as any).testLogin = testLogin;

console.log('🔧 Debug functions loaded');
console.log('Run: testLogin() to test the login flow');
