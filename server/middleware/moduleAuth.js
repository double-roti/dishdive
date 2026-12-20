const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Auth tokens must be signed by the team's authentication service (Ayaan's module).
// Demo auth uses the same secret only when expressly enabled in development.
async function requireLogin(req, res, next) {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Please log in to continue.' });
  if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Server login configuration is missing.' });
  try {
    const claims = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const id = claims.userId || claims.id || claims._id || claims.sub;
    if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) {
      return res.status(401).json({ message: 'Login token has an invalid user ID.' });
    }
    const user = await User.findById(id).select('-password');
    if (!user || user.isBanned) return res.status(403).json({ message: 'Account is unavailable or suspended.' });
    req.account = user; // Look up DB role rather than trusting a role claim.
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    }
    next(error);
  }
}

const allowRoles = (...roles) => (req, res, next) => {
  if (!req.account || !roles.includes(req.account.role)) {
    return res.status(403).json({ message: `Requires ${roles.join(' or ')} access.` });
  }
  next();
};

module.exports = { requireLogin, allowRoles };
