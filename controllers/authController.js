const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { prisma } = require('../config/prisma');
const { computeUserTargets } = require('../utils/helpers');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...rest } = user;
  return {
    ...rest,
    fitnessGoals: rest.fitnessGoals || 'maintenance',
    dailyCalorieTarget: rest.dailyCalorieTarget ?? 2000,
    dailyProteinTarget: rest.dailyProteinTarget ?? 150,
    dailyCarbsTarget: rest.dailyCarbsTarget ?? 250,
    dailyFatTarget: rest.dailyFatTarget ?? 65,
    dailyWaterTarget: rest.dailyWaterTarget ?? 8
  };
};

const sendTokenResponse = (user, statusCode, res) => {
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: 'JWT secret not configured'
    });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });

  res.status(statusCode).json({
    success: true,
    token,
    user: sanitizeUser(user)
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password, age, weight, height, gender, fitnessGoals } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    const parsedAge = Number.isFinite(Number(age)) && Number(age) > 0 ? Math.round(Number(age)) : undefined;
    const parsedWeight = Number.isFinite(Number(weight)) && Number(weight) > 0 ? Number(weight) : undefined;
    const parsedHeight = Number.isFinite(Number(height)) && Number(height) > 0 ? Number(height) : undefined;
    const validGoals = ['weight_loss', 'muscle_gain', 'maintenance', 'endurance', 'weight_gain'];
    const goal = validGoals.includes(fitnessGoals) ? fitnessGoals : 'maintenance';
    const validGenders = ['male', 'female', 'other'];
    const normalizedGender = validGenders.includes(gender) ? gender : undefined;

    const targets = computeUserTargets({
      weight: parsedWeight,
      height: parsedHeight,
      age: parsedAge,
      gender: normalizedGender,
      fitnessGoals: goal
    });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        authProvider: 'local',
        age: parsedAge,
        weight: parsedWeight,
        height: parsedHeight,
        gender: normalizedGender,
        fitnessGoals: goal,
        ...targets
      }
    });

    return sendTokenResponse(user, 201, res);
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }
    return res.status(400).json({
      success: false,
      message: error.message || 'Registration failed'
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email and password'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: 'This account uses Google Sign-In. Please continue with Google.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    return sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Login error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Login failed'
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: sanitizeUser(req.user)
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Change password for authenticated user
// @route   PUT /api/auth/password
// @access  Private
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.password) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Current password is incorrect' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to update password'
    });
  }
};

// @desc    Google OAuth - verify ID token and create/login user
// @route   POST /api/auth/google
// @access  Public
exports.googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Google ID token is required'
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID === 'your_google_client_id_here') {
      return res.status(500).json({
        success: false,
        message: 'Google OAuth is not configured on the server'
      });
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google token'
      });
    }

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture: avatar } = payload;
    const normalizedEmail = email.trim().toLowerCase();

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId }, { email: normalizedEmail }]
      }
    });

    if (user) {
      if (!user.googleId || (!user.avatar && avatar)) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: user.googleId || googleId,
            authProvider: 'google',
            avatar: user.avatar || avatar
          }
        });
      }
    } else {
      user = await prisma.user.create({
        data: {
          name: name || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          googleId,
          avatar,
          authProvider: 'google'
        }
      });
    }

    return sendTokenResponse(user, 200, res);
  } catch (error) {
    console.error('Google auth error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Google authentication failed'
    });
  }
};

exports.sanitizeUser = sanitizeUser;
