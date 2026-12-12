const express = require('express');
const { createSampleData, deleteSampleData } = require('../controllers/sampleController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();
router.use(protect);
router.post('/', createSampleData);
router.delete('/', deleteSampleData);
module.exports = router;
