const { prisma } = require('../config/prisma');
const { calculateCaloriesBurned, MET_VALUES, calculateStreak, isValidObjectId } = require('../utils/helpers');

const VALID_TYPES = ['cardio', 'strength', 'flexibility', 'hiit', 'sports'];
const VALID_INTENSITIES = ['low', 'moderate', 'high'];

const normalizeExercises = (exercises) => {
  if (!Array.isArray(exercises)) return [];
  return exercises
    .filter(ex => ex && typeof ex.name === 'string' && ex.name.trim())
    .map(ex => ({
      name: ex.name.trim(),
      sets: ex.sets !== undefined && ex.sets !== '' ? parseInt(ex.sets, 10) || null : null,
      reps: ex.reps !== undefined && ex.reps !== '' ? parseInt(ex.reps, 10) || null : null,
      weight: ex.weight !== undefined && ex.weight !== '' ? parseFloat(ex.weight) || 0 : 0,
      duration: ex.duration !== undefined && ex.duration !== '' ? parseInt(ex.duration, 10) || null : null
    }));
};

// @desc    Get all workouts for user
// @route   GET /api/workouts
// @access  Private
exports.getWorkouts = async (req, res) => {
  try {
    const { type, days, limit } = req.query;
    const where = { userId: req.user.id };

    if (type && VALID_TYPES.includes(type)) {
      where.type = type;
    }

    if (days && Number(days) > 0) {
      const start = new Date();
      start.setDate(start.getDate() - Number(days));
      where.date = { gte: start };
    }

    const workouts = await prisma.workout.findMany({
      where,
      orderBy: { date: 'desc' },
      ...(limit && Number(limit) > 0 ? { take: Number(limit) } : {})
    });

    return res.status(200).json({
      success: true,
      count: workouts.length,
      data: workouts
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single workout
// @route   GET /api/workouts/:id
// @access  Private
exports.getWorkout = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid workout ID' });
    }

    const workout = await prisma.workout.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!workout) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: workout
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new workout
// @route   POST /api/workouts
// @access  Private
exports.createWorkout = async (req, res) => {
  try {
    const { name, type, duration, caloriesBurned, intensity, exercises, notes, date } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Workout name is required' });
    }

    const normalizedType = VALID_TYPES.includes(type) ? type : 'strength';
    const parsedDuration = parseInt(duration, 10);
    if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
      return res.status(400).json({ success: false, message: 'Duration must be a positive number' });
    }

    let parsedCalories = parseInt(caloriesBurned, 10);
    if (!Number.isFinite(parsedCalories) || parsedCalories <= 0) {
      const metMap = { ...MET_VALUES, strength: 6, flexibility: 3, sports: 7 };
      const metValue = metMap[normalizedType] || 5;
      const userWeight = req.user.weight || 70;
      parsedCalories = calculateCaloriesBurned(userWeight, parsedDuration, metValue);
    }

    const workout = await prisma.workout.create({
      data: {
        userId: req.user.id,
        name: name.trim(),
        type: normalizedType,
        duration: parsedDuration,
        caloriesBurned: parsedCalories,
        intensity: VALID_INTENSITIES.includes(intensity) ? intensity : 'moderate',
        exercises: normalizeExercises(exercises),
        notes: notes ? String(notes).slice(0, 500) : null,
        date: date ? new Date(date) : new Date()
      }
    });

    return res.status(201).json({
      success: true,
      data: workout
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update workout
// @route   PUT /api/workouts/:id
// @access  Private
exports.updateWorkout = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid workout ID' });
    }

    const existing = await prisma.workout.findUnique({
      where: { id: req.params.id }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found'
      });
    }

    if (existing.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this workout'
      });
    }

    const { name, type, duration, caloriesBurned, intensity, exercises, notes, date } = req.body;
    const updateData = {};
    if (name !== undefined && name.trim()) updateData.name = name.trim();
    if (type !== undefined && VALID_TYPES.includes(type)) updateData.type = type;
    if (duration !== undefined && Number(duration) > 0) updateData.duration = parseInt(duration, 10);
    if (caloriesBurned !== undefined && Number(caloriesBurned) > 0) updateData.caloriesBurned = parseInt(caloriesBurned, 10);
    if (intensity !== undefined && VALID_INTENSITIES.includes(intensity)) updateData.intensity = intensity;
    if (exercises !== undefined) updateData.exercises = normalizeExercises(exercises);
    if (notes !== undefined) updateData.notes = notes ? String(notes).slice(0, 500) : null;
    if (date !== undefined) updateData.date = new Date(date);

    const workout = await prisma.workout.update({
      where: { id: req.params.id },
      data: updateData
    });

    return res.status(200).json({
      success: true,
      data: workout
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete workout
// @route   DELETE /api/workouts/:id
// @access  Private
exports.deleteWorkout = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid workout ID' });
    }

    const workout = await prisma.workout.findUnique({
      where: { id: req.params.id }
    });

    if (!workout) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found'
      });
    }

    if (workout.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this workout'
      });
    }

    await prisma.workout.delete({
      where: { id: req.params.id }
    });

    return res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get workout statistics
// @route   GET /api/workouts/stats
// @access  Private
exports.getWorkoutStats = async (req, res) => {
  try {
    const workouts = await prisma.workout.findMany({
      where: { userId: req.user.id },
      orderBy: { date: 'desc' }
    });

    const totalWorkouts = workouts.length;
    const totalCaloriesBurned = workouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0);
    const totalDuration = workouts.reduce((s, w) => s + (w.duration || 0), 0);
    const maxCaloriesBurned = totalWorkouts ? Math.max(...workouts.map(w => w.caloriesBurned || 0)) : 0;
    const maxDuration = totalWorkouts ? Math.max(...workouts.map(w => w.duration || 0)) : 0;

    const byTypeMap = {};
    workouts.forEach(w => {
      if (!byTypeMap[w.type]) {
        byTypeMap[w.type] = { _id: w.type, type: w.type, count: 0, totalCalories: 0, totalDuration: 0 };
      }
      byTypeMap[w.type].count += 1;
      byTypeMap[w.type].totalCalories += w.caloriesBurned || 0;
      byTypeMap[w.type].totalDuration += w.duration || 0;
    });

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalWorkouts,
          totalCaloriesBurned,
          totalDuration,
          avgDuration: totalWorkouts ? Math.round(totalDuration / totalWorkouts) : 0,
          maxCaloriesBurned,
          maxDuration,
          streak: calculateStreak(workouts)
        },
        byType: Object.values(byTypeMap)
      }
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};
