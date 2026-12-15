const moment = require('moment');
const { prisma } = require('../config/prisma');
const { safeUserSelect } = require('../middleware/auth');
const {
  calculateBMI,
  calculateBMR,
  calculateDailyCalories,
  calculateMacroDistribution,
  calculateStreak,
  computeUserTargets
} = require('../utils/helpers');
const { successResponse, errorResponse } = require('../utils/responseHandler');

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: safeUserSelect
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      user: {
        ...user,
        fitnessGoals: user.fitnessGoals || 'maintenance',
        dailyCalorieTarget: user.dailyCalorieTarget ?? 2000,
        dailyProteinTarget: user.dailyProteinTarget ?? 150,
        dailyCarbsTarget: user.dailyCarbsTarget ?? 250,
        dailyFatTarget: user.dailyFatTarget ?? 65,
        dailyWaterTarget: user.dailyWaterTarget ?? 8
      }
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get calculated health stats
// @route   GET /api/users/stats
// @access  Private
exports.getUserStats = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: safeUserSelect
    });

    const bmi = calculateBMI(user.weight, user.height);
    const bmr = calculateBMR(user.weight, user.height, user.age, user.gender);
    const dailyCalories = bmr
      ? calculateDailyCalories(bmr, 'moderate', user.fitnessGoals)
      : user.dailyCalorieTarget ?? 2000;

    const stats = {
      bmi: bmi ? parseFloat(bmi) : null,
      bmr: bmr ? Math.round(bmr) : null,
      dailyCalories,
      macroDistribution: calculateMacroDistribution(dailyCalories, user.fitnessGoals)
    };

    return successResponse(res, stats, 'User stats calculated successfully');
  } catch (error) {
    return errorResponse(res, 'Error calculating user stats');
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const existing = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: safeUserSelect
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const {
      name,
      email,
      age,
      weight,
      height,
      gender,
      fitnessGoals,
      dailyCalorieTarget,
      dailyProteinTarget,
      dailyCarbsTarget,
      dailyFatTarget,
      dailyWaterTarget
    } = req.body;

    const updateData = {};
    if (name !== undefined && name.trim()) updateData.name = name.trim();
    if (email !== undefined && email.trim()) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== existing.email) {
        const dup = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (dup) {
          return res.status(400).json({ success: false, message: 'Email is already in use' });
        }
        updateData.email = normalizedEmail;
      }
    }

    if (age !== undefined && age !== '') updateData.age = Math.round(Number(age));
    if (weight !== undefined && weight !== '') updateData.weight = Number(weight);
    if (height !== undefined && height !== '') updateData.height = Number(height);
    if (gender !== undefined && ['male', 'female', 'other'].includes(gender)) updateData.gender = gender;
    if (fitnessGoals !== undefined && ['weight_loss', 'muscle_gain', 'maintenance', 'endurance', 'weight_gain'].includes(fitnessGoals)) {
      updateData.fitnessGoals = fitnessGoals;
    }

    const nextWeight = updateData.weight ?? existing.weight;
    const nextHeight = updateData.height ?? existing.height;
    const nextAge = updateData.age ?? existing.age;
    const nextGender = updateData.gender ?? existing.gender;
    const nextGoal = updateData.fitnessGoals ?? existing.fitnessGoals ?? 'maintenance';

    const autoTargets = computeUserTargets({
      weight: nextWeight,
      height: nextHeight,
      age: nextAge,
      gender: nextGender,
      fitnessGoals: nextGoal
    });

    updateData.dailyCalorieTarget =
      dailyCalorieTarget !== undefined && dailyCalorieTarget !== '' && Number(dailyCalorieTarget) > 0
        ? Math.round(Number(dailyCalorieTarget))
        : autoTargets.dailyCalorieTarget;

    updateData.dailyProteinTarget =
      dailyProteinTarget !== undefined && dailyProteinTarget !== '' && Number(dailyProteinTarget) > 0
        ? Math.round(Number(dailyProteinTarget))
        : autoTargets.dailyProteinTarget;

    updateData.dailyCarbsTarget =
      dailyCarbsTarget !== undefined && dailyCarbsTarget !== '' && Number(dailyCarbsTarget) > 0
        ? Math.round(Number(dailyCarbsTarget))
        : autoTargets.dailyCarbsTarget;

    updateData.dailyFatTarget =
      dailyFatTarget !== undefined && dailyFatTarget !== '' && Number(dailyFatTarget) > 0
        ? Math.round(Number(dailyFatTarget))
        : autoTargets.dailyFatTarget;

    if (dailyWaterTarget !== undefined && dailyWaterTarget !== '' && Number(dailyWaterTarget) > 0) {
      updateData.dailyWaterTarget = Math.round(Number(dailyWaterTarget));
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: safeUserSelect
    });

    return res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to update profile'
    });
  }
};

// @desc    Get comprehensive user dashboard data
// @route   GET /api/users/dashboard
// @access  Private
exports.getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const thirtyDaysAgo = moment().subtract(30, 'days').startOf('day').toDate();
    const sevenDaysAgo = moment().subtract(6, 'days').startOf('day').toDate();
    const todayStart = moment().startOf('day').toDate();
    const todayEnd = moment().endOf('day').toDate();

    const [workouts, nutritionEntries, hydrationEntries, progressEntries] = await Promise.all([
      prisma.workout.findMany({
        where: { userId },
        orderBy: { date: 'desc' }
      }),
      prisma.nutrition.findMany({
        where: { userId, date: { gte: thirtyDaysAgo } },
        orderBy: { date: 'desc' }
      }),
      prisma.hydration.findMany({
        where: { userId, date: { gte: thirtyDaysAgo } },
        orderBy: { date: 'desc' }
      }),
      prisma.progress.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        take: 10
      })
    ]);

    // Today's totals
    const todayNutrition = nutritionEntries.filter(n => {
      const d = n.date || n.createdAt;
      return d >= todayStart && d <= todayEnd;
    });
    const caloriesConsumed = Math.round(todayNutrition.reduce((s, n) => s + (n.totalCalories || 0), 0));
    const proteinConsumed = Math.round(todayNutrition.reduce((s, n) => s + (n.totalProtein || 0), 0) * 10) / 10;
    const carbsConsumed = Math.round(todayNutrition.reduce((s, n) => s + (n.totalCarbs || 0), 0) * 10) / 10;
    const fatConsumed = Math.round(todayNutrition.reduce((s, n) => s + (n.totalFat || 0), 0) * 10) / 10;

    const todayWorkouts = workouts.filter(w => {
      const d = w.date || w.createdAt;
      return d >= todayStart && d <= todayEnd;
    });
    const caloriesBurnedToday = todayWorkouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0);

    const todayHydration = hydrationEntries.find(h => h.date >= todayStart && h.date <= todayEnd);
    const waterGlasses = todayHydration ? todayHydration.glasses : 0;
    const waterTarget = user.dailyWaterTarget ?? 8;
    const calorieTarget = user.dailyCalorieTarget ?? 2000;

    // Weekly metrics
    const weekWorkouts = workouts.filter(w => (w.date || w.createdAt) >= sevenDaysAgo);
    const weeklyCaloriesBurned = weekWorkouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0);
    const weeklyDuration = weekWorkouts.reduce((s, w) => s + (w.duration || 0), 0);

    // Build 7-day rolling series
    const weeklySeries = [];
    for (let i = 6; i >= 0; i--) {
      const dayMoment = moment().subtract(i, 'days');
      const dayKey = dayMoment.format('YYYY-MM-DD');

      const dayBurned = workouts
        .filter(w => moment(w.date || w.createdAt).format('YYYY-MM-DD') === dayKey)
        .reduce((s, w) => s + (w.caloriesBurned || 0), 0);

      const dayConsumed = Math.round(
        nutritionEntries
          .filter(n => moment(n.date || n.createdAt).format('YYYY-MM-DD') === dayKey)
          .reduce((s, n) => s + (n.totalCalories || 0), 0)
      );

      const dayHydra = hydrationEntries.find(h => moment(h.date).format('YYYY-MM-DD') === dayKey);

      weeklySeries.push({
        date: dayKey,
        label: dayMoment.format('ddd'),
        caloriesConsumed: dayConsumed,
        caloriesBurned: dayBurned,
        waterGlasses: dayHydra ? dayHydra.glasses : 0
      });
    }

    // Streak & BMI
    const streak = calculateStreak(workouts);
    const bmiValue = calculateBMI(user.weight, user.height);
    let bmiCategory = null;
    if (bmiValue) {
      const b = parseFloat(bmiValue);
      bmiCategory = b < 18.5 ? 'Underweight' : b < 25 ? 'Normal weight' : b < 30 ? 'Overweight' : 'Obese';
    }

    // Dynamic Health Score (0-100)
    const nutritionScore = calorieTarget > 0 ? Math.min((caloriesConsumed / calorieTarget) * 30, 30) : 0;
    const hydrationScore = waterTarget > 0 ? Math.min((waterGlasses / waterTarget) * 25, 25) : 0;
    const workoutScore = Math.min(weekWorkouts.length * 9, 35);
    const streakBonus = Math.min(streak * 2, 10);
    const basePresence = workouts.length > 0 || nutritionEntries.length > 0 || hydrationEntries.length > 0 ? 0 : 15;
    const healthScore = Math.min(100, Math.round(nutritionScore + hydrationScore + workoutScore + streakBonus + basePresence));

    // Real Achievements
    const hydratedDays = hydrationEntries.filter(h => h.glasses >= waterTarget).length;
    const achievements = [
      { id: 'first_login', icon: 'sparkles', title: 'TrackBuddy Member', desc: 'Started your wellness journey', earned: true },
      { id: 'workout_1', icon: 'dumbbell', title: 'First Rep', desc: 'Logged your first workout', earned: workouts.length >= 1 },
      { id: 'workout_10', icon: 'trophy', title: 'Dedicated Athlete', desc: 'Completed 10 workouts', earned: workouts.length >= 10 },
      { id: 'streak_3', icon: 'flame', title: '3-Day Momentum', desc: 'Workout streak of 3+ days', earned: streak >= 3 },
      { id: 'streak_7', icon: 'zap', title: 'Week Warrior', desc: 'Workout streak of 7+ days', earned: streak >= 7 },
      { id: 'hydration_goal', icon: 'droplets', title: 'Hydration Hero', desc: 'Hit daily water goal', earned: hydratedDays >= 1 },
      { id: 'body_checkin', icon: 'activity', title: 'Metrics Tracker', desc: 'Logged body composition progress', earned: progressEntries.length >= 1 }
    ];

    // Recent activities
    const recentActivities = [
      ...workouts.slice(0, 5).map(w => ({
        id: w.id,
        kind: 'workout',
        title: w.name,
        subtitle: `${w.type} • ${w.duration} min • ${w.intensity || 'moderate'}`,
        metric: `-${w.caloriesBurned} cal`,
        date: w.date || w.createdAt
      })),
      ...todayNutrition.slice(0, 4).map(n => ({
        id: n.id,
        kind: 'nutrition',
        title: `${n.mealType.charAt(0).toUpperCase() + n.mealType.slice(1)} log`,
        subtitle: `${n.foodItems?.length || 0} item(s)`,
        metric: `+${Math.round(n.totalCalories)} cal`,
        date: n.date || n.createdAt
      }))
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 6);

    return res.status(200).json({
      success: true,
      data: {
        user: {
          ...user,
          fitnessGoals: user.fitnessGoals || 'maintenance',
          dailyCalorieTarget: calorieTarget,
          dailyProteinTarget: user.dailyProteinTarget ?? 150,
          dailyCarbsTarget: user.dailyCarbsTarget ?? 250,
          dailyFatTarget: user.dailyFatTarget ?? 65,
          dailyWaterTarget: waterTarget
        },
        healthScore,
        streak,
        bmi: { value: bmiValue ? parseFloat(bmiValue) : null, category: bmiCategory },
        todayStats: {
          caloriesConsumed,
          proteinConsumed,
          carbsConsumed,
          fatConsumed,
          caloriesBurned: caloriesBurnedToday,
          workoutsToday: todayWorkouts.length,
          waterGlasses,
          waterMl: waterGlasses * 250,
          waterTarget,
          calorieTarget
        },
        weeklyStats: {
          workoutsCompleted: weekWorkouts.length,
          totalCaloriesBurned: weeklyCaloriesBurned,
          totalDuration: weeklyDuration,
          averageWorkoutDuration: weekWorkouts.length ? Math.round(weeklyDuration / weekWorkouts.length) : 0,
          totalWorkoutsAllTime: workouts.length
        },
        weeklySeries,
        achievements,
        recentWorkouts: workouts.slice(0, 5),
        recentActivities,
        latestProgress: progressEntries[0] || null
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to load dashboard data'
    });
  }
};
