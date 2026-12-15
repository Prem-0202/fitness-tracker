const jwt = require('jsonwebtoken');
const { prisma } = require('../config/prisma');
const { isValidObjectId } = require('../utils/helpers');

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  googleId: true,
  authProvider: true,
  avatar: true,
  age: true,
  weight: true,
  height: true,
  gender: true,
  fitnessGoals: true,
  dailyCalorieTarget: true,
  dailyProteinTarget: true,
  dailyCarbsTarget: true,
  dailyFatTarget: true,
  dailyWaterTarget: true,
  createdAt: true,
  updatedAt: true
};

// Protect routes
exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id || !isValidObjectId(decoded.id)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token'
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: safeUserSelect
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user?.role || 'unknown'} is not authorized to access this route`
      });
    }
    next();
  };
};

exports.safeUserSelect = safeUserSelect;
