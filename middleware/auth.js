const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── Protect: verify JWT and attach user ─────────────────────────────────────
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // password is select:false — no need to exclude it explicitly here
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({ message: 'User not found — token may be stale' });
      }

      if (req.user.isBanned) {
        return res.status(403).json({ message: 'Your account has been suspended. Contact support.' });
      }

      next();
    } catch (error) {
      const msg =
        error.name === 'TokenExpiredError'
          ? 'Session expired — please log in again'
          : 'Not authorized — invalid token';
      return res.status(401).json({ message: msg });
    }
  } else {
    return res.status(401).json({ message: 'Not authorized — no token provided' });
  }
};

// ─── Admin only guard ─────────────────────────────────────────────────────────
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied: Admins only' });
  }
};

module.exports = { protect, adminOnly };
