const express = require('express');
const { body, validationResult } = require('express-validator');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();


// ─── Validation helper ────────────────────────────────────────────────────────
const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: errors.array()[0].msg });
    return false;
  }
  return true;
};

// ─── Validation rules for creating a ride ─────────────────────────────────────
const createRideRules = [
  body('origin').trim().notEmpty().withMessage('Origin is required').isLength({ max: 120 }),
  body('destination').trim().notEmpty().withMessage('Destination is required').isLength({ max: 120 }),
  // datetime-local sends 'YYYY-MM-DDTHH:mm' (no seconds) — new Date() handles this correctly
  body('time').notEmpty().withMessage('Ride time is required').custom((v) => {
    if (isNaN(new Date(v).getTime())) throw new Error('Invalid date/time');
    return true;
  }),
  body('totalSeats').isInt({ min: 1, max: 8 }).withMessage('Seats must be 1–8'),
  body('vehicle').optional().isLength({ max: 80 }),
  body('notes').optional().isLength({ max: 300 }),
  body('rideType').optional().isIn(['car', 'bike']).withMessage('Ride type must be car or bike'),
];

// ─────────────────────────────────────────────────────────────────────────────
// SPECIFIC string-path routes MUST come before dynamic /:id routes
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/rides/create
router.post('/create', protect, createRideRules, async (req, res) => {
  if (!validate(req, res)) return;
  try {
    const { origin, destination, time, totalSeats, vehicle, notes, rideType } = req.body;
    const rideTime = new Date(time);
    if (rideTime <= new Date()) {
      return res.status(400).json({ message: 'Ride time must be in the future' });
    }
    const ride = await Ride.create({
      creatorId: req.user._id,
      origin, destination,
      time: rideTime,
      totalSeats: Number(totalSeats),
      availableSeats: Number(totalSeats),
      vehicle: vehicle || '',
      notes: notes || '',
      rideType: rideType || 'car',
    });
    await ride.populate('creatorId', 'name email');
    res.status(201).json(ride);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create ride' });
  }
});

// GET /api/rides (paginated list)
router.get('/', protect, async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type && ['car', 'bike'].includes(type)) filter.rideType = type;
    if (status && ['active', 'full', 'completed', 'cancelled'].includes(status)) {
      filter.status = status;
    } else {
      filter.status = { $in: ['active', 'full'] };
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [rides, total] = await Promise.all([
      Ride.find(filter)
        .populate('creatorId', 'name email')
        .populate('participants', 'name email')
        .sort({ time: 1 })
        .skip(skip)
        .limit(Number(limit)),
      Ride.countDocuments(filter),
    ]);
    res.json({ rides, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch rides' });
  }
});

// GET /api/rides/my  — rides created by the current user
router.get('/my', protect, async (req, res) => {
  try {
    const rides = await Ride.find({ creatorId: req.user._id })
      .populate('creatorId', 'name email')
      .populate('participants', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(rides);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch your rides' });
  }
});

// GET /api/rides/joined — rides the current user has joined via Booking
router.get('/joined', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id, status: 'joined' })
      .populate({ path: 'rideId', populate: { path: 'creatorId', select: 'name email' } });
    const rides = bookings.map((b) => b.rideId).filter(Boolean);
    res.json(rides);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch joined rides' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH routes with a sub-path — must come BEFORE the bare /:id wildcard
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/rides/:id/cancel — creator cancels the ride (uses POST to avoid PATCH routing conflicts)
router.post('/:id/cancel', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found' });

    if (String(ride.creatorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the ride creator can cancel it' });
    }
    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({ message: `Ride is already ${ride.status}` });
    }

    // findByIdAndUpdate bypasses the pre-save hook so 'cancelled' is not overwritten
    const updated = await Ride.findByIdAndUpdate(
      ride._id,
      { $set: { status: 'cancelled' } },
      { new: true }
    ).populate('creatorId', 'name email').populate('participants', 'name email');

    await Booking.updateMany({ rideId: ride._id, status: 'joined' }, { status: 'cancelled' });

    res.json({ message: 'Ride cancelled successfully', ride: updated });
  } catch (err) {
    console.error('CANCEL ERROR:', err);
    res.status(500).json({ message: 'Failed to cancel ride' });
  }
});

// PATCH /api/rides/:id/complete — creator marks the ride as done
router.patch('/:id/complete', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found' });

    if (String(ride.creatorId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the ride creator can mark it complete' });
    }
    if (['cancelled', 'completed'].includes(ride.status)) {
      return res.status(400).json({ message: `Ride is already ${ride.status}` });
    }

    // findByIdAndUpdate bypasses the pre-save hook so 'completed' is not overwritten
    const updated = await Ride.findByIdAndUpdate(
      ride._id,
      { $set: { status: 'completed' } },
      { new: true }
    ).populate('creatorId', 'name email').populate('participants', 'name email');

    // Increment rideCount for every participant and the creator
    await User.updateMany(
      { _id: { $in: [...ride.participants, ride.creatorId] } },
      { $inc: { rideCount: 1 } }
    );

    res.json({ message: 'Ride marked as completed', ride: updated });
  } catch (err) {
    console.error('COMPLETE ERROR:', err);
    res.status(500).json({ message: 'Failed to complete ride' });
  }
});

// GET /api/rides/:id — single ride
router.get('/:id', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('creatorId', 'name email')
      .populate('participants', 'name email');
    if (!ride) return res.status(404).json({ message: 'Ride not found' });
    res.json(ride);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch ride' });
  }
});

// POST /api/rides/:id/join — atomic seat booking (no race conditions)
router.post('/:id/join', protect, async (req, res) => {
  try {
    const existingRide = await Ride.findById(req.params.id);
    if (!existingRide) return res.status(404).json({ message: 'Ride not found' });

    if (String(existingRide.creatorId) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot join your own ride' });
    }

    const existingBooking = await Booking.findOne({
      rideId: existingRide._id,
      userId: req.user._id,
      status: 'joined',
    });
    if (existingBooking) {
      return res.status(400).json({ message: 'You have already joined this ride' });
    }

    // Atomic: condition + update in one operation prevents overbooking
    const ride = await Ride.findOneAndUpdate(
      { _id: req.params.id, status: 'active', availableSeats: { $gt: 0 } },
      { $inc: { availableSeats: -1 }, $push: { participants: req.user._id } },
      { new: true }
    );

    if (!ride) {
      return res.status(400).json({ message: 'This ride is full or no longer available' });
    }

    if (ride.availableSeats <= 0) {
      await Ride.findByIdAndUpdate(ride._id, { status: 'full' });
      ride.status = 'full';
    }

    await Booking.create({ rideId: ride._id, userId: req.user._id });
    await ride.populate('creatorId', 'name email');
    await ride.populate('participants', 'name email');

    res.json({ message: 'Successfully joined the ride!', ride });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to join ride' });
  }
});

// POST /api/rides/:id/leave — leave a ride and free the seat
router.post('/:id/leave', protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found' });

    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({ message: 'Cannot leave a completed or cancelled ride' });
    }

    const booking = await Booking.findOne({ rideId: ride._id, userId: req.user._id, status: 'joined' });
    if (!booking) return res.status(400).json({ message: 'You have not joined this ride' });

    booking.status = 'cancelled';
    await booking.save();

    await Ride.findByIdAndUpdate(ride._id, {
      $inc: { availableSeats: 1 },
      $pull: { participants: req.user._id },
    });

    // Re-open if it was full
    await Ride.findOneAndUpdate(
      { _id: ride._id, status: 'full', availableSeats: { $gt: 0 } },
      { status: 'active' }
    );

    const updated = await Ride.findById(ride._id)
      .populate('creatorId', 'name email')
      .populate('participants', 'name email');

    res.json({ message: 'You have left the ride', ride: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to leave ride' });
  }
});

module.exports = router;
