const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Counter = require('../models/Counter');
const { getDueStatus, getDaysRemaining } = require('../utils/taskHelpers');

const formatTask = (task) => ({
  ...task.toObject(),
  dueStatus: getDueStatus(task.dueDate, task.status),
  daysRemaining: getDaysRemaining(task.dueDate, task.status),
});

const getTasks = async (req, res) => {
  const { search, status, priority, category, projectId, sortBy = 'createdAt', order = 'desc', page = 1, limit = 50 } = req.query;
  const query = { userId: req.user._id };

  if (search) query.title = { $regex: search, $options: 'i' };
  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (category) query.category = { $regex: category, $options: 'i' };
  if (projectId === 'none') query.projectId = null;
  else if (projectId && mongoose.Types.ObjectId.isValid(projectId)) query.projectId = projectId;

  const allowedSorts = ['createdAt', 'dueDate', 'priority', 'title', 'status'];
  const sortField = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
  const sort = { [sortField]: order === 'asc' ? 1 : -1 };
  const skip = (Number(page) - 1) * Number(limit);
  const [tasks, total] = await Promise.all([
    Task.find(query).sort(sort).skip(skip).limit(Number(limit)).populate('projectId', 'name'),
    Task.countDocuments(query),
  ]);

  res.json({ success: true, data: { tasks: tasks.map(formatTask), total, page: Number(page), pages: Math.ceil(total / limit) } });
};

const getTask = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid task ID' });
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id }).populate('projectId', 'name');
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  res.json({ success: true, data: { task: formatTask(task) } });
};

const createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  const { title, description, priority, status, dueDate, category, projectId } = req.body;
  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId))
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    const proj = await Project.findOne({ _id: projectId, userId: req.user._id });
    if (!proj) return res.status(400).json({ success: false, message: 'Project not found' });
  }

  const taskNumber = await Counter.getNextSequence(`task_${req.user._id}`);
  const task = await Task.create({
    userId: req.user._id, taskNumber, title, description, priority, status,
    dueDate: dueDate || null, category,
    projectId: projectId && mongoose.Types.ObjectId.isValid(projectId) ? projectId : null,
    completedAt: status === 'Completed' ? new Date() : null,
  });
  const populated = await task.populate('projectId', 'name');
  res.status(201).json({ success: true, message: 'Task created', data: { task: formatTask(populated) } });
};

const updateTask = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid task ID' });
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  const { title, description, priority, status, dueDate, category, projectId } = req.body;
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (category !== undefined) task.category = category;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (projectId !== undefined) {
    if (projectId) {
      if (!mongoose.Types.ObjectId.isValid(projectId))
        return res.status(400).json({ success: false, message: 'Invalid project ID' });
      const proj = await Project.findOne({ _id: projectId, userId: req.user._id });
      if (!proj) return res.status(400).json({ success: false, message: 'Project not found' });
      task.projectId = projectId;
    } else {
      task.projectId = null;
    }
  }
  if (status !== undefined) {
    task.status = status;
    task.completedAt = status === 'Completed' ? new Date() : null;
  }

  await task.save();
  const populated = await task.populate('projectId', 'name');
  res.json({ success: true, message: 'Task updated', data: { task: formatTask(populated) } });
};

const updateTaskStatus = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid task ID' });
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  const { status } = req.body;
  if (!['Todo', 'In Progress', 'Completed'].includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });

  task.status = status;
  task.completedAt = status === 'Completed' ? new Date() : null;
  await task.save();
  const populated = await task.populate('projectId', 'name');
  res.json({ success: true, message: 'Status updated', data: { task: formatTask(populated) } });
};

const deleteTask = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid task ID' });
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  res.json({ success: true, message: 'Task deleted' });
};

module.exports = { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask };
