/**
 * Start a fresh isolated server on port 5001 and test cancel/complete
 */
process.env.PORT = '5001';
require('dotenv').config();

const express = require('express');
const rateLimit = require('express-rate-limit');
const http = require('http');
const Ride = require('./models/Ride');
const Booking = require('./models/Booking');
const User = require('./models/User');
const { protect } = require('./middleware/auth');
const connectDB = require('./config/db');

const PORT = 5001;

async function main() {
  await connectDB();

  const app = express();
  app.use(express.json());

  const router = express.Router();

  // Cancel
  router.patch('/:id/cancel', protect, async (req, res) => {
    console.log('[TEST SERVER] CANCEL HIT id:', req.params.id);
    try {
      const ride = await Ride.findById(req.params.id);
      if (!ride) return res.status(404).json({ message: 'Ride not found' });
      if (String(ride.creatorId) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Not creator' });
      }
      if (['completed', 'cancelled'].includes(ride.status)) {
        return res.status(400).json({ message: `Already ${ride.status}` });
      }
      const updated = await Ride.findByIdAndUpdate(
        ride._id, { $set: { status: 'cancelled' } }, { new: true }
      );
      await Booking.updateMany({ rideId: ride._id, status: 'joined' }, { status: 'cancelled' });
      res.json({ message: 'Cancelled', status: updated.status });
    } catch (e) {
      console.error('[CANCEL ERROR]', e);
      res.status(500).json({ message: e.message });
    }
  });

  // Complete
  router.patch('/:id/complete', protect, async (req, res) => {
    console.log('[TEST SERVER] COMPLETE HIT id:', req.params.id);
    try {
      const ride = await Ride.findById(req.params.id);
      if (!ride) return res.status(404).json({ message: 'Ride not found' });
      if (String(ride.creatorId) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Not creator' });
      }
      if (['cancelled', 'completed'].includes(ride.status)) {
        return res.status(400).json({ message: `Already ${ride.status}` });
      }
      const updated = await Ride.findByIdAndUpdate(
        ride._id, { $set: { status: 'completed' } }, { new: true }
      );
      res.json({ message: 'Completed', status: updated.status });
    } catch (e) {
      console.error('[COMPLETE ERROR]', e);
      res.status(500).json({ message: e.message });
    }
  });

  app.use('/api/rides', router);
  app.use('/api/auth', require('./routes/auth'));
  app.use((req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` }));

  const server = http.createServer(app);
  server.listen(PORT, () => console.log(`🧪 Test server on port ${PORT}`));

  // Give server time to start then run tests
  await new Promise(r => setTimeout(r, 1000));

  function req(method, path, body, token) {
    return new Promise((resolve, reject) => {
      const d = body ? JSON.stringify(body) : null;
      const r = http.request({
        hostname: 'localhost', port: PORT,
        path: '/api' + path, method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(d ? { 'Content-Length': d.length } : {})
        }
      }, res => {
        let s = '';
        res.on('data', c => s += c);
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(s) }));
      });
      r.on('error', reject);
      if (d) r.write(d);
      r.end();
    });
  }

  const login = await req('POST', '/auth/login', { email: 'admin@college.edu', password: 'password123' });
  console.log('Login:', login.status, login.body.email);
  const token = login.body.token;

  const future = new Date(Date.now() + 7200000).toISOString();
  const c1 = await req('POST', '/api/rides/create', {
    origin: 'A', destination: 'B', time: future, totalSeats: 2, rideType: 'car'
  }, token);
  console.log('Wait - rides router not mounted on this test server for create');
  
  // Use MY rides endpoint to get an existing ride to cancel
  const myRides = await req('GET', '/api/rides/my', null, token);
  console.log('Note: /api/rides not mounted here for GET - expected 404');

  // Login to port 5000 (user's real server) to get a ride ID, then cancel via port 5001
  console.log('\n=== Now testing cancel on ISOLATED server (port 5001) ===');
  
  // Create a ride via raw Mongoose
  const adminUser = await User.findOne({ email: 'admin@college.edu' });
  const rideDoc = await Ride.create({
    creatorId: adminUser._id,
    origin: 'TestCancel', destination: 'TestOK',
    time: new Date(Date.now() + 7200000),
    totalSeats: 1, availableSeats: 1,
    vehicle: '', notes: '', rideType: 'car',
    status: 'active'
  });
  console.log('Created ride directly:', rideDoc._id, 'status:', rideDoc.status);

  const cancelRes = await req('PATCH', `/rides/${rideDoc._id}/cancel`, {}, token);
  console.log('\nCANCEL result:', cancelRes.status, JSON.stringify(cancelRes.body));

  const completeDoc = await Ride.create({
    creatorId: adminUser._id,
    origin: 'TestComplete', destination: 'TestOK2',
    time: new Date(Date.now() + 7200000),
    totalSeats: 1, availableSeats: 1,
    vehicle: '', notes: '', rideType: 'car',
    status: 'active'
  });
  const completeRes = await req('PATCH', `/rides/${completeDoc._id}/complete`, {}, token);
  console.log('COMPLETE result:', completeRes.status, JSON.stringify(completeRes.body));

  server.close();
  process.exit(0);
}

main().catch(e => { console.error('FATAL:', e.message, e.stack); process.exit(1); });
