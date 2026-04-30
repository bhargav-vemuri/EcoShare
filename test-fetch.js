async function testFetch() {
  try {
    const regRes = await fetch('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Creation Tester ' + Date.now(),
        email: 'creator' + Date.now() + '@college.edu',
        password: 'password123'
      })
    });
    const regData = await regRes.json();
    console.log('Reg Result:', regData);
    const token = regData.token;
    
    // Create Ride
    const rideRes = await fetch('http://localhost:5000/api/rides/create', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({
        origin: 'A',
        destination: 'B',
        time: '2026-04-28T10:23',
        totalSeats: 3,
        vehicle: '',
        notes: '',
        rideType: 'car'
      })
    });
    
    const rideJson = await rideRes.json();
    console.log('Ride Creation Response:', rideRes.status, rideJson);
    
    // GET Rides
    const allRides = await fetch('http://localhost:5000/api/rides', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const allRidesJson = await allRides.json();
    console.log('All Rides:', allRides.status, allRidesJson.length);
    
  } catch(e) {
    console.error('Fetch Error:', e.message);
  }
  process.exit();
}

testFetch();
