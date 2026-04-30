/**
 * Direct API test for cancel and complete routes
 * Run: node test-cancel-complete.js
 */
const http = require('http');

function apiRequest(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api' + path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

(async () => {
  console.log('\n=== Eco Share Cancel/Complete API Test ===\n');

  // 1. Login as admin
  const loginRes = await apiRequest('POST', '/auth/login', {
    email: 'admin@college.edu',
    password: 'password123',
  });
  if (loginRes.status !== 200) {
    console.error('❌ Login failed:', loginRes.status, loginRes.body);
    process.exit(1);
  }
  const token = loginRes.body.token;
  console.log('✅ Logged in as:', loginRes.body.email, '| role:', loginRes.body.role);

  // 2. Create a test ride to cancel
  const futureTime = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const rideRes = await apiRequest('POST', '/rides/create', {
    origin: 'Test Gate',
    destination: 'Test Station',
    time: futureTime,
    totalSeats: 2,
    rideType: 'car',
  }, token);
  if (rideRes.status !== 201) {
    console.error('❌ Create ride failed:', rideRes.status, rideRes.body);
    process.exit(1);
  }
  const rideId = rideRes.body._id;
  console.log('✅ Created ride:', rideId, '| status:', rideRes.body.status);

  // 3. Test CANCEL
  console.log('\n--- Testing PATCH /rides/:id/cancel ---');
  const cancelRes = await apiRequest('POST', `/rides/${rideId}/cancel`, {}, token);
  console.log('Cancel → HTTP', cancelRes.status);
  console.log('Cancel → Body:', JSON.stringify(cancelRes.body, null, 2));

  // 4. Create another ride to complete
  const rideRes2 = await apiRequest('POST', '/rides/create', {
    origin: 'Complete Gate',
    destination: 'Complete Station',
    time: futureTime,
    totalSeats: 1,
    rideType: 'car',
  }, token);
  const rideId2 = rideRes2.body._id;
  console.log('\n✅ Created ride 2:', rideId2);

  // 5. Test COMPLETE
  console.log('\n--- Testing PATCH /rides/:id/complete ---');
  const completeRes = await apiRequest('PATCH', `/rides/${rideId2}/complete`, {}, token);
  console.log('Complete → HTTP', completeRes.status);
  console.log('Complete → Body:', JSON.stringify(completeRes.body, null, 2));

  // 6. Verify GET /rides/my shows correct statuses
  console.log('\n--- Testing GET /rides/my ---');
  const myRides = await apiRequest('GET', '/rides/my', null, token);
  const summary = myRides.body.map
    ? myRides.body.map(r => `  ${r.origin} → ${r.destination} | status: ${r.status} | creatorId.name: ${r.creatorId?.name || r.creatorId}`)
    : myRides.body;
  console.log('My Rides:');
  if (Array.isArray(summary)) summary.forEach(s => console.log(s));
  else console.log(summary);

  console.log('\n=== Test Complete ===');
})().catch(err => {
  console.error('FATAL:', err.message);
  process.exit(1);
});
