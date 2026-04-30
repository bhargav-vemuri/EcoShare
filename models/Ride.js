const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    origin: {
      type: String,
      required: [true, 'Origin is required'],
      trim: true,
      maxlength: [120, 'Origin too long'],
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      maxlength: [120, 'Destination too long'],
    },
    time: {
      type: Date,
      required: [true, 'Ride time is required'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats are required'],
      min: [1, 'Must have at least 1 seat'],
      max: [8, 'Cannot have more than 8 seats'],
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['active', 'full', 'completed', 'cancelled'],
      default: 'active',
    },
    vehicle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Vehicle description too long'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Notes cannot exceed 300 characters'],
    },
    rideType: {
      type: String,
      enum: ['car', 'bike'],
      default: 'car',
    },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

// ─── Indexes for fast queries ─────────────────────────────────────────────────
rideSchema.index({ status: 1, time: 1 });       // list active rides sorted by time
rideSchema.index({ creatorId: 1 });              // my rides lookup
rideSchema.index({ participants: 1 });            // rides user joined

// ─── Auto-update status when seats fill up ────────────────────────────────────
rideSchema.pre('save', function () {
  // Never touch terminal statuses — completed/cancelled are final
  if (this.status === 'completed' || this.status === 'cancelled') return;

  if (this.availableSeats <= 0) {
    this.availableSeats = 0;
    this.status = 'full';
  } else if (this.status === 'full' && this.availableSeats > 0) {
    this.status = 'active'; // reopen if someone leaves
  }
});

module.exports = mongoose.model('Ride', rideSchema);
