const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    rideId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['joined', 'cancelled'],
      default: 'joined',
    },
  },
  { timestamps: true }
);

// ─── Index for fast lookups ───────────────────────────────────────────────────
// NOT unique so a user can re-join (cancel then join again) the same ride.
// Uniqueness is enforced at the application level in the route.
bookingSchema.index({ rideId: 1, userId: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
