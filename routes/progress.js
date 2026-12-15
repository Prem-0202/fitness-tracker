const express = require('express');
const {
  getProgressEntries,
  createProgressEntry,
  deleteProgressEntry,
  getProgressStats
} = require('../controllers/progressController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/stats', getProgressStats);
router.get('/stats/progress', getProgressStats);

router.route('/')
  .get(getProgressEntries)
  .post(createProgressEntry);

router.delete('/:id', deleteProgressEntry);

module.exports = router;
