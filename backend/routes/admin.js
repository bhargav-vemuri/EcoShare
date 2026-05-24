const express = require('express');
const User = require('../models/User');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// All admin routes require auth + admin role
router.use(protect, adminOnly);

// @route   GET /api/admin/users
// @desc    Get all users (paginated)
// @access  Admin
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(),
    ]);

    res.json({ users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// @route   GET /api/admin/rides
// @desc    Get all rides (paginated)
// @access  Admin
router.get('/rides', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [rides, total] = await Promise.all([
      Ride.find()
        .populate('creatorId', 'name email')
        .populate('participants', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Ride.countDocuments(),
    ]);

    res.json({ rides, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch rides' });
  }
});

// @route   GET /api/admin/stats
// @desc    Get platform statistics
// @access  Admin
router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalRides, activeRides, completedRides, cancelledRides, totalBookings, bannedUsers] =
      await Promise.all([
        User.countDocuments(),
        Ride.countDocuments(),
        Ride.countDocuments({ status: 'active' }),
        Ride.countDocuments({ status: 'completed' }),
        Ride.countDocuments({ status: 'cancelled' }),
        Booking.countDocuments({ status: 'joined' }),
        User.countDocuments({ isBanned: true }),
      ]);

    res.json({
      totalUsers,
      totalRides,
      activeRides,
      completedRides,
      cancelledRides,
      totalBookings,
      bannedUsers,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

// @route   DELETE /api/admin/rides/:id
// @desc    Delete a ride and its bookings
// @access  Admin
router.delete('/rides/:id', async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: 'Ride not found' });

    await Ride.findByIdAndDelete(req.params.id);
    await Booking.deleteMany({ rideId: req.params.id });

    res.json({ message: 'Ride deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete ride' });
  }
});

// @route   PATCH /api/admin/users/:id/ban
// @desc    Ban or unban a user
// @access  Admin
router.patch('/users/:id/ban', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot ban an admin user' });
    }

    user.isBanned = !user.isBanned;
    await user.save();

    res.json({
      message: `User ${user.isBanned ? 'banned' : 'unbanned'} successfully`,
      isBanned: user.isBanned,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user ban status' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete a user and all their rides/bookings
// @access  Admin
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete an admin account' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    // Delete all their rides and related bookings
    const userRides = await Ride.find({ creatorId: user._id }).select('_id');
    const rideIds = userRides.map((r) => r._id);

    await Promise.all([
      Ride.deleteMany({ creatorId: user._id }),
      Booking.deleteMany({ $or: [{ userId: user._id }, { rideId: { $in: rideIds } }] }),
      User.findByIdAndDelete(user._id),
    ]);

    res.json({ message: 'User and all associated data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// @route   PATCH /api/admin/users/:id/role
// @desc    Change a user's role (user ↔ admin)
// @access  Admin
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be "user" or "admin"' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot change your own role' });
    }

    user.role = role;
    await user.save();

    res.json({ message: `User role updated to "${role}"`, user });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user role' });
  }
});

module.exports = router;
