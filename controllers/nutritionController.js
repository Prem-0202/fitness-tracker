const moment = require('moment');
const { prisma } = require('../config/prisma');
const { isValidObjectId } = require('../utils/helpers');

const VALID_MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];

const normalizeMealType = (meal) => {
  if (!meal) return 'breakfast';
  const m = String(meal).toLowerCase().trim();
  if (m === 'snack') return 'snacks';
  return VALID_MEALS.includes(m) ? m : 'breakfast';
};

const normalizeFoodItem = (item) => ({
  name: String(item.name || '').trim(),
  calories: Math.max(0, Number(item.calories) || 0),
  protein: Math.max(0, Number(item.protein) || 0),
  carbs: Math.max(0, Number(item.carbs) || 0),
  fat: Math.max(0, Number(item.fat) || 0),
  quantity: Math.max(0.1, Number(item.quantity) || 1),
  unit: item.unit ? String(item.unit) : 'g',
  time: item.time ? String(item.time) : moment().format('hh:mm A')
});

const computeNutritionTotals = (foodItems, isFlatPerServing = false) => {
  // Note: when unit is 'g', calories/protein/carbs/fat are already calculated for that gram weight.
  // When unit is 'serving', multiply by quantity unless already total.
  return foodItems.reduce(
    (acc, item) => {
      const multiplier = !isFlatPerServing && item.unit === 'serving' ? item.quantity || 1 : 1;
      acc.totalCalories += (item.calories || 0) * multiplier;
      acc.totalProtein += (item.protein || 0) * multiplier;
      acc.totalCarbs += (item.carbs || 0) * multiplier;
      acc.totalFat += (item.fat || 0) * multiplier;
      return acc;
    },
    { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 }
  );
};

// @desc    Get all nutrition entries for user
// @route   GET /api/nutrition
// @access  Private
exports.getNutritionEntries = async (req, res) => {
  try {
    const { days, date } = req.query;
    const where = { userId: req.user.id };

    if (date) {
      const start = moment(date).startOf('day').toDate();
      const end = moment(date).endOf('day').toDate();
      where.date = { gte: start, lte: end };
    } else if (days && Number(days) > 0) {
      where.date = { gte: moment().subtract(Number(days), 'days').startOf('day').toDate() };
    }

    const nutrition = await prisma.nutrition.findMany({
      where,
      orderBy: { date: 'desc' }
    });

    return res.status(200).json({
      success: true,
      count: nutrition.length,
      data: nutrition
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create nutrition entry (supports foodItems[] OR flat single food item)
// @route   POST /api/nutrition
// @access  Private
exports.createNutritionEntry = async (req, res) => {
  try {
    const mealType = normalizeMealType(req.body.mealType || req.body.meal);
    const targetDate = req.body.date ? moment(req.body.date) : moment();
    const dayStart = targetDate.clone().startOf('day').toDate();
    const dayEnd = targetDate.clone().endOf('day').toDate();

    let items = [];
    if (Array.isArray(req.body.foodItems) && req.body.foodItems.length > 0) {
      items = req.body.foodItems
        .filter(it => it && it.name && String(it.name).trim())
        .map(normalizeFoodItem);
    } else if (req.body.name && String(req.body.name).trim()) {
      items = [normalizeFoodItem(req.body)];
    }

    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: 'At least one food item with a name is required'
      });
    }

    // Upsert into existing meal document for that day and mealType
    const existing = await prisma.nutrition.findFirst({
      where: {
        userId: req.user.id,
        mealType,
        date: { gte: dayStart, lte: dayEnd }
      }
    });

    if (existing) {
      const mergedItems = [...(existing.foodItems || []), ...items];
      const totals = computeNutritionTotals(mergedItems);
      const updated = await prisma.nutrition.update({
        where: { id: existing.id },
        data: {
          foodItems: mergedItems,
          totalCalories: Math.round(totals.totalCalories * 10) / 10,
          totalProtein: Math.round(totals.totalProtein * 10) / 10,
          totalCarbs: Math.round(totals.totalCarbs * 10) / 10,
          totalFat: Math.round(totals.totalFat * 10) / 10,
          notes: req.body.notes ?? existing.notes
        }
      });

      return res.status(201).json({
        success: true,
        data: updated
      });
    }

    const totals = computeNutritionTotals(items);
    const created = await prisma.nutrition.create({
      data: {
        userId: req.user.id,
        mealType,
        foodItems: items,
        totalCalories: Math.round(totals.totalCalories * 10) / 10,
        totalProtein: Math.round(totals.totalProtein * 10) / 10,
        totalCarbs: Math.round(totals.totalCarbs * 10) / 10,
        totalFat: Math.round(totals.totalFat * 10) / 10,
        date: targetDate.toDate(),
        notes: req.body.notes ? String(req.body.notes).slice(0, 500) : null
      }
    });

    return res.status(201).json({
      success: true,
      data: created
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get daily nutrition summary
// @route   GET /api/nutrition/daily
// @access  Private
exports.getDailyNutrition = async (req, res) => {
  try {
    const targetDate = req.query.date ? moment(req.query.date) : moment();
    const dayStart = targetDate.clone().startOf('day').toDate();
    const dayEnd = targetDate.clone().endOf('day').toDate();

    const entries = await prisma.nutrition.findMany({
      where: {
        userId: req.user.id,
        date: { gte: dayStart, lte: dayEnd }
      },
      orderBy: { createdAt: 'asc' }
    });

    const mealsByType = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: []
    };

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    entries.forEach(meal => {
      const key = normalizeMealType(meal.mealType);
      mealsByType[key].push(meal);
      totalCalories += meal.totalCalories || 0;
      totalProtein += meal.totalProtein || 0;
      totalCarbs += meal.totalCarbs || 0;
      totalFat += meal.totalFat || 0;
    });

    return res.status(200).json({
      success: true,
      data: {
        date: targetDate.format('YYYY-MM-DD'),
        meals: mealsByType,
        totals: {
          calories: Math.round(totalCalories),
          protein: Math.round(totalProtein * 10) / 10,
          carbs: Math.round(totalCarbs * 10) / 10,
          fat: Math.round(totalFat * 10) / 10
        },
        goals: {
          calories: req.user.dailyCalorieTarget ?? 2000,
          protein: req.user.dailyProteinTarget ?? 150,
          carbs: req.user.dailyCarbsTarget ?? 250,
          fat: req.user.dailyFatTarget ?? 65
        }
      }
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Add food item to meal
// @route   POST /api/nutrition/food
// @access  Private
exports.addFoodItem = exports.createNutritionEntry;

// @desc    Delete a single food item from a nutrition meal document
// @route   DELETE /api/nutrition/:id/items/:itemIndex
// @access  Private
exports.deleteFoodItem = async (req, res) => {
  try {
    const { id, itemIndex } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid nutrition entry ID' });
    }

    const idx = parseInt(itemIndex, 10);
    const entry = await prisma.nutrition.findUnique({ where: { id } });

    if (!entry) {
      return res.status(404).json({ success: false, message: 'Nutrition entry not found' });
    }
    if (entry.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const foodItems = entry.foodItems || [];
    if (!Number.isFinite(idx) || idx < 0 || idx >= foodItems.length) {
      return res.status(400).json({ success: false, message: 'Invalid food item index' });
    }

    const remaining = foodItems.filter((_, i) => i !== idx);
    if (remaining.length === 0) {
      await prisma.nutrition.delete({ where: { id } });
      return res.status(200).json({ success: true, data: null });
    }

    const totals = computeNutritionTotals(remaining);
    const updated = await prisma.nutrition.update({
      where: { id },
      data: {
        foodItems: remaining,
        totalCalories: Math.round(totals.totalCalories * 10) / 10,
        totalProtein: Math.round(totals.totalProtein * 10) / 10,
        totalCarbs: Math.round(totals.totalCarbs * 10) / 10,
        totalFat: Math.round(totals.totalFat * 10) / 10
      }
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete entire nutrition meal entry
// @route   DELETE /api/nutrition/:id
// @access  Private
exports.deleteNutritionEntry = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid nutrition entry ID' });
    }

    const entry = await prisma.nutrition.findUnique({ where: { id } });
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Nutrition entry not found' });
    }
    if (entry.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await prisma.nutrition.delete({ where: { id } });
    return res.status(200).json({ success: true, data: {} });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
