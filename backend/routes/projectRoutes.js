const express = require('express');
const { body } = require('express-validator');
const { getProjects, getProject, createProject, updateProject, updateProjectProgress, updateProjectStatus, deleteProject } = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', getProjects);
router.get('/:id', getProject);
router.post('/', [body('name').trim().notEmpty().withMessage('Project name is required')], createProject);
router.put('/:id', updateProject);
router.patch('/:id/progress', updateProjectProgress);
router.patch('/:id/status', updateProjectStatus);
router.delete('/:id', deleteProject);

module.exports = router;
