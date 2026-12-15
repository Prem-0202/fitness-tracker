const { prisma } = require('../config/prisma');
const { calculateBMI, isValidObjectId } = require('../utils/helpers');

const optionalFloat = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

// @desc    Get all progress entries for user
// @route   GET /api/progress
// @access  Private
exports.getProgressEntries = async (req, res) => {
  try {
    const progress = await prisma.progress.findMany({
      where: { userId: req.user.id },
      orderBy: { date: 'desc' }
    });

    return res.status(200).json({
      success: true,
      count: progress.length,
      data: progress
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create progress entry
// @route   POST /api/progress
// @access  Private
exports.createProgressEntry = async (req, res) => {
  try {
    const { weight, bodyFat, muscleMass, measurements, notes, date } = req.body;
    const parsedWeight = Number(weight);

    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid weight is required'
      });
    }

    const cleanMeasurements = measurements
      ? {
          chest: optionalFloat(measurements.chest),
          waist: optionalFloat(measurements.waist),
          hips: optionalFloat(measurements.hips),
          arms: optionalFloat(measurements.arms),
          thighs: optionalFloat(measurements.thighs)
        }
      : null;

    const hasMeasurement = cleanMeasurements && Object.values(cleanMeasurements).some(v => v !== null);

    const progress = await prisma.progress.create({
      data: {
        userId: req.user.id,
        weight: parsedWeight,
        bodyFat: optionalFloat(bodyFat),
        muscleMass: optionalFloat(muscleMass),
        measurements: hasMeasurement ? cleanMeasurements : null,
        notes: notes ? String(notes).slice(0, 500) : null,
        date: date ? new Date(date) : new Date()
      }
    });

    // Keep user's current weight synced to latest progress entry
    await prisma.user.update({
      where: { id: req.user.id },
      data: { weight: parsedWeight }
    });

    return res.status(201).json({
      success: true,
      data: progress
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete progress entry
// @route   DELETE /api/progress/:id
// @access  Private
exports.deleteProgressEntry = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress ID' });
    }

    const existing = await prisma.progress.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Progress entry not found' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await prisma.progress.delete({ where: { id: req.params.id } });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get progress statistics
// @route   GET /api/progress/stats
// @access  Private
exports.getProgressStats = async (req, res) => {
  try {
    const days = Number(req.query.days);
    const where = { userId: req.user.id };
    if (days > 0) {
      const start = new Date();
      start.setDate(start.getDate() - days);
      where.date = { gte: start };
    }

    const progress = await prisma.progress.findMany({
      where,
      orderBy: { date: 'asc' },
      select: {
        id: true,
        weight: true,
        bodyFat: true,
        muscleMass: true,
        date: true
      }
    });

    const userHeight = req.user.height;
    const weightProgress = progress.map(entry => ({
      id: entry.id,
      date: entry.date,
      weight: entry.weight,
      bodyFat: entry.bodyFat,
      muscleMass: entry.muscleMass,
      bmi: userHeight ? parseFloat(calculateBMI(entry.weight, userHeight)) : null
    }));

    return res.status(200).json({
      success: true,
      data: weightProgress
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};
