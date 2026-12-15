const moment = require('moment');
const { prisma } = require('../config/prisma');
const { isValidObjectId } = require('../utils/helpers');

// Add or update today's hydration entry
exports.addHydration = async (req, res) => {
  try {
    const { glasses, amount, date } = req.body;
    const userId = req.user.id;

    if (typeof glasses !== 'number' || !Number.isFinite(glasses) || glasses < 0 || glasses > 30) {
      return res.status(400).json({
        success: false,
        message: 'Glasses must be a number between 0 and 30'
      });
    }

    if (amount !== undefined && (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a non-negative number'
      });
    }

    const parsedGlasses = Math.round(glasses);
    const computedAmount = amount !== undefined ? Math.round(amount) : parsedGlasses * 250;

    const targetMoment = date ? moment(date) : moment();
    const dayStart = targetMoment.clone().startOf('day').toDate();
    const dayEnd = targetMoment.clone().endOf('day').toDate();

    const existingToday = await prisma.hydration.findFirst({
      where: {
        userId,
        date: { gte: dayStart, lte: dayEnd }
      },
      orderBy: { updatedAt: 'desc' }
    });

    let hydration;
    if (existingToday) {
      hydration = await prisma.hydration.update({
        where: { id: existingToday.id },
        data: {
          glasses: parsedGlasses,
          amount: computedAmount
        }
      });
    } else {
      hydration = await prisma.hydration.create({
        data: {
          userId,
          glasses: parsedGlasses,
          amount: computedAmount,
          date: targetMoment.toDate()
        }
      });
    }

    return res.status(201).json({
      success: true,
      data: hydration
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Get hydration data + 7-day summary series
exports.getHydration = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date, limit = 30 } = req.query;

    const where = { userId };
    if (date) {
      const startDate = moment(date).startOf('day').toDate();
      const endDate = moment(date).endOf('day').toDate();
      where.date = { gte: startDate, lte: endDate };
    }

    const hydration = await prisma.hydration.findMany({
      where,
      orderBy: { date: 'desc' },
      take: parseInt(limit, 10) || 30
    });

    // Also compute last 7 days series cleanly
    const sevenDaysAgo = moment().subtract(6, 'days').startOf('day').toDate();
    const weekRows = await prisma.hydration.findMany({
      where: { userId, date: { gte: sevenDaysAgo } },
      orderBy: { date: 'desc' }
    });

    const weeklySeries = [];
    for (let i = 6; i >= 0; i--) {
      const d = moment().subtract(i, 'days');
      const key = d.format('YYYY-MM-DD');
      const match = weekRows.find(r => moment(r.date).format('YYYY-MM-DD') === key);
      weeklySeries.push({
        date: key,
        label: d.format('ddd'),
        glasses: match ? match.glasses : 0,
        amount: match ? match.amount : 0
      });
    }

    return res.json({
      success: true,
      data: hydration,
      weeklySeries
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update hydration entry
exports.updateHydration = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid hydration ID' });
    }

    const existing = await prisma.hydration.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Hydration entry not found'
      });
    }

    const { glasses, amount } = req.body;
    const parsedGlasses = Math.max(0, Math.min(30, Math.round(Number(glasses) || 0)));

    const hydration = await prisma.hydration.update({
      where: { id },
      data: {
        glasses: parsedGlasses,
        amount: amount !== undefined ? Math.max(0, Math.round(Number(amount))) : parsedGlasses * 250
      }
    });

    return res.json({
      success: true,
      data: hydration
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Delete hydration entry
exports.deleteHydration = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid hydration ID' });
    }

    const existing = await prisma.hydration.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Hydration entry not found'
      });
    }

    await prisma.hydration.delete({ where: { id } });

    return res.json({
      success: true,
      message: 'Hydration entry deleted'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
