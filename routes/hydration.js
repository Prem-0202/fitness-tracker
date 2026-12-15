const express = require('express');
const router = express.Router();
const { addHydration, getHydration, updateHydration, deleteHydration } = require('../controllers/hydrationcontroller');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/addhydra', addHydration);
router.post('/', addHydration);

router.get('/gethydra', getHydration);
router.get('/', getHydration);

router.put('/:id', updateHydration);
router.delete('/:id', deleteHydration);

module.exports = router;
