const express = require('express');
const { body } = require('express-validator');
const { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask } = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', getTasks);
router.get('/:id', getTask);
router.post('/', [body('title').trim().notEmpty().withMessage('Title is required')], createTask);
router.put('/:id', updateTask);
router.patch('/:id/status', updateTaskStatus);
router.delete('/:id', deleteTask);

module.exports = router;
