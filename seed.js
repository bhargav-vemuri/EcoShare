/**
 * Standalone seed script — run this manually to reset MongoDB data:
 *   node seed.js           → seed only if DB is empty
 *   node seed.js --reset   → wipe all data then re-seed
 *
 * Use this when connecting MongoDB Compass for the first time.
 */
require('dotenv').config();
const mongoose = require('mongoose');

const run = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/ecoshare';
  const isReset = process.argv.includes('--reset');

  console.log(`🔗 Connecting to: ${mongoUri}`);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('✅ Connected');

  if (isReset) {
    // Wipe all collections before re-seeding
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      await db.collection(col.name).deleteMany({});
      console.log(`🗑️  Cleared collection: ${col.name}`);
    }
    console.log('');
  }

  const seedDemoData = require('./seedData');
  await seedDemoData();

  await mongoose.disconnect();
  console.log('\n🎉 Done! You can now log in with:');
  console.log('   admin@college.edu   / password123');
  console.log('   student@college.edu / password123');
  console.log('   sara@college.edu    / password123');
  process.exit(0);
};

run().catch((err) => {
  console.error('❌ Seed script failed:', err.message);
  process.exit(1);
});
