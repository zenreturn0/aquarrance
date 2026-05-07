(async () => {
  console.log('=== DATA ISOLATION VERIFICATION ===\n');
  
  const baseUrl = 'http://localhost:3001';
  
  // Test 1: Alice (user=2) tries to delete Bob's aquarium (ID=12, should fail)
  console.log('1. Alice (user=2) attempts to delete Bob\'s aquarium (ID=12)...');
  try {
    const delRes = await fetch(baseUrl + '/api/aquariums/12?userId=2&role=superadmin', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });
    const delData = await delRes.json();
    console.log('   Status:', delRes.status);
    console.log('   Response:', delData.error || delData.message || 'Success');
    if (delRes.status === 403 && delData.error && delData.error.includes('Unauthorized')) {
      console.log('   ✓ PASS: Delete blocked (403 Forbidden)');
    } else if (delData.error && delData.error.includes('Unauthorized')) {
      console.log('   ✓ PASS: Delete blocked with error');
    } else {
      console.log('   ? Issue: Expected Unauthorized error');
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }
  
  // Test 2: Alice deactivates her own aquarium (ID=17, should succeed)
  console.log('\n2. Alice (user=2) deactivates her own aquarium (ID=17)...');
  try {
    const statusRes = await fetch(baseUrl + '/api/aquariums/17/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: false, userId: 2, role: 'superadmin' })
    });
    const statusData = await statusRes.json();
    console.log('   Status:', statusRes.status);
    console.log('   Response:', statusData.ok ? '✓ Updated' : statusData.error);
    if (statusData.ok) {
      console.log('   ✓ PASS: Alice can deactivate her own aquarium');
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }
  
  // Test 3: Bob tries to deactivate Alice's aquarium (ID=17, should fail)
  console.log('\n3. Bob (user=3) attempts to deactivate Alice\'s aquarium (ID=17)...');
  try {
    const statusRes = await fetch(baseUrl + '/api/aquariums/17/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: true, userId: 3, role: 'superadmin' })
    });
    const statusData = await statusRes.json();
    console.log('   Status:', statusRes.status);
    console.log('   Response:', statusData.error || statusData.message || 'Success');
    if (statusRes.status === 403 && statusData.error && statusData.error.includes('Unauthorized')) {
      console.log('   ✓ PASS: Update blocked (403 Forbidden)');
    } else if (statusData.error && statusData.error.includes('Unauthorized')) {
      console.log('   ✓ PASS: Update blocked with Unauthorized error');
    } else {
      console.log('   ? Issue: Expected Unauthorized error');
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }
  
  // Test 4: Alice fetches archived aquariums (should see only hers = Archives 1-5)
  console.log('\n4. Alice (user=2) fetches archived aquariums...');
  try {
    const archRes = await fetch(baseUrl + '/api/aquariums/archived?userId=2&userRole=superadmin');
    const archData = await archRes.json();
    console.log('   Aquariums returned:', archData.aquariums?.length || 0);
    if (archData.aquariums && archData.aquariums.length > 0) {
      const isAllAlice = archData.aquariums.every(a => a.created_by_superadmin === 2);
      console.log('   All owned by Alice:', isAllAlice);
      if (isAllAlice) {
        console.log('   ✓ PASS: Only Alice\'s archived aquariums shown');
      } else {
        console.log('   ✗ FAIL: Some archives not owned by Alice:', archData.aquariums.map(a => ({ name: a.name, owner: a.created_by_superadmin })));
      }
    } else {
      console.log('   ✓ PASS: No unauthorized data visible');
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }
  
  // Test 5: Bob fetches archived aquariums (should see none)
  console.log('\n5. Bob (user=3) fetches archived aquariums...');
  try {
    const archRes = await fetch(baseUrl + '/api/aquariums/archived?userId=3&userRole=superadmin');
    const archData = await archRes.json();
    console.log('   Aquariums returned:', archData.aquariums?.length || 0);
    if (archData.aquariums && archData.aquariums.length === 0) {
      console.log('   ✓ PASS: Bob sees no archived aquariums (as expected)');
    } else if (!archData.aquariums || archData.aquariums.length === 0) {
      console.log('   ✓ PASS: No unauthorized data visible');
    } else {
      console.log('   ✗ FAIL: Bob should not see other users\' archived aquariums');
    }
  } catch (e) {
    console.log('   Error:', e.message);
  }
  
  console.log('\n=== DATA ISOLATION FIXES VERIFICATION COMPLETE ===');
})().catch(e => console.error('Error:', e.message));

