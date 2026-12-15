const express = require('express');
const { getProfile, updateProfile, getDashboard, getUserStats } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/stats', getUserStats);
router.get('/dashboard', getDashboard);

module.exports = router;
