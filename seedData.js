const User = require('./models/User');
const Ride = require('./models/Ride');

const seedDemoData = async () => {
  try {
    // Check if users already exist — safe to call on every startup
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('ℹ️  Demo data already seeded — skipping.');
      return;
    }

    console.log('🌱 Seeding demo data into MongoDB...');

    // ── Create Users ──────────────────────────────────────────────────────────
    // Passwords are plain-text here; the User pre-save hook hashes them.
    const admin = await User.create({
      name: 'Eco Admin',
      email: 'admin@college.edu',
      password: 'password123',
      role: 'admin',
    });

    const student = await User.create({
      name: 'John Student',
      email: 'student@college.edu',
      password: 'password123',
    });

    const sara = await User.create({
      name: 'Sara Green',
      email: 'sara@college.edu',
      password: 'password123',
    });

    // ── Create Rides ──────────────────────────────────────────────────────────
    const now = new Date();

    // Ride 1 — active, Sara has joined (student is creator — sara is participant)
    await Ride.create({
      creatorId: student._id,
      origin: 'North Campus Gate',
      destination: 'Central Library',
      time: new Date(now.getTime() + 2 * 60 * 60 * 1000), // 2 hours from now
      totalSeats: 4,
      availableSeats: 3,
      participants: [sara._id],         // ← only other riders, never the creator
      vehicle: 'Blue Honda Civic',
      notes: 'Students only — car with good music!',
      rideType: 'car',
    });

    // Ride 2 — active bike ride by Sara
    await Ride.create({
      creatorId: sara._id,
      origin: 'Main Hostel Block A',
      destination: 'City Center Mall',
      time: new Date(now.getTime() + 5 * 60 * 60 * 1000), // 5 hours from now
      totalSeats: 1,
      availableSeats: 1,
      participants: [],
      vehicle: 'Electric Bicycle',
      notes: 'Bringing a spare helmet!',
      rideType: 'bike',
    });

    // Ride 3 — full car ride tomorrow (participants are only non-creator users)
    await Ride.create({
      creatorId: student._id,
      origin: 'IT Block',
      destination: 'Railway Station',
      time: new Date(now.getTime() + 24 * 60 * 60 * 1000), // Tomorrow
      totalSeats: 3,
      availableSeats: 0,
      status: 'full',
      participants: [sara._id, admin._id], // ← creator (student) is NOT in participants
      vehicle: 'White Swift Dzire',
      notes: 'Leaving sharp at 8 AM!',
      rideType: 'car',
    });

    console.log('✅ Demo data seeded successfully!');
    console.log('   👤 admin@college.edu   / password123  (Admin account)');
    console.log('   👤 student@college.edu / password123  (Student account)');
    console.log('   👤 sara@college.edu    / password123  (Student account)');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    if (error.code === 11000) {
      console.error('   Duplicate key — data may already be partially seeded.');
    }
  }
};

module.exports = seedDemoData;
