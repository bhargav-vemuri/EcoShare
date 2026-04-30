const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error('MONGO_URI is not defined in .env');
    }

    let usingMemory = false;

    try {
      // ── Try real MongoDB first (MongoDB Compass / Atlas) ──────────────────
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host} [${mongoUri}]`);
    } catch (err) {
      // ── Fallback: In-Memory MongoDB for zero-config demo mode ─────────────
      console.warn('⚠️  Could not connect to real MongoDB. Falling back to in-memory demo DB...');
      console.warn('    Tip: Install & start MongoDB to persist your data across restarts.');

      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const memoryUri = mongoServer.getUri();

      await mongoose.connect(memoryUri);
      console.log(`🚀 Demo Mode: In-memory DB started [${memoryUri}]`);
      usingMemory = true;
    }

    // ── Auto-seed on BOTH real MongoDB and in-memory DB ────────────────────
    // seedDemoData() checks internally if data already exists, so it's safe
    // to call every startup — it only seeds on a fresh / empty database.
    const seedDemoData = require('../seedData');
    await seedDemoData();

    if (!usingMemory) {
      console.log('💡 Connected to MongoDB Compass / real DB. Data persists across restarts.');
      console.log('   Admin login → admin@college.edu / password123');
    }
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
