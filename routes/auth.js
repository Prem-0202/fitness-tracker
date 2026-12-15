const express = require('express');
const { register, login, getMe, updatePassword, googleAuth } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.get('/me', protect, getMe);
router.put('/password', protect, updatePassword);

module.exports = router;
