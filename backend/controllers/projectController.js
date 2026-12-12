const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Counter = require('../models/Counter');

const getProjects = async (req, res) => {
  const { search, status, priority, sortBy = 'createdAt', order = 'desc', page = 1, limit = 50 } = req.query;
  const query = { userId: req.user._id };
  if (search) query.name = { $regex: search, $options: 'i' };
  if (status) query.status = status;
  if (priority) query.priority = priority;

  const sort = { [sortBy]: order === 'asc' ? 1 : -1 };
  const skip = (Number(page) - 1) * Number(limit);
  const [projects, total] = await Promise.all([
    Project.find(query).sort(sort).skip(skip).limit(Number(limit)),
    Project.countDocuments(query),
  ]);

  const projectsWithCounts = await Promise.all(
    projects.map(async (p) => {
      const [totalTasks, completedTasks] = await Promise.all([
        Task.countDocuments({ projectId: p._id, userId: req.user._id }),
        Task.countDocuments({ projectId: p._id, userId: req.user._id, status: 'Completed' }),
      ]);
      return { ...p.toObject(), totalTasks, completedTasks };
    })
  );

  res.json({ success: true, data: { projects: projectsWithCounts, total, page: Number(page), pages: Math.ceil(total / limit) } });
};

const getProject = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

  const [totalTasks, completedTasks, tasks] = await Promise.all([
    Task.countDocuments({ projectId: project._id, userId: req.user._id }),
    Task.countDocuments({ projectId: project._id, userId: req.user._id, status: 'Completed' }),
    Task.find({ projectId: project._id, userId: req.user._id }).sort({ createdAt: -1 }),
  ]);

  res.json({ success: true, data: { project: { ...project.toObject(), totalTasks, completedTasks }, tasks } });
};

const createProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  const { name, description, priority, status, startDate, dueDate, progress } = req.body;
  if (startDate && dueDate && new Date(dueDate) < new Date(startDate))
    return res.status(400).json({ success: false, message: 'Due date cannot be before start date' });

  const projectNumber = await Counter.getNextSequence(`project_${req.user._id}`);
  const project = await Project.create({
    userId: req.user._id, projectNumber, name, description, priority, status,
    startDate: startDate || null, dueDate: dueDate || null,
    progress: status === 'Completed' ? 100 : (progress || 0),
  });
  res.status(201).json({ success: true, message: 'Project created', data: { project } });
};

const updateProject = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

  const { name, description, priority, status, startDate, dueDate, progress } = req.body;
  const newStart = startDate !== undefined ? startDate : project.startDate;
  const newDue = dueDate !== undefined ? dueDate : project.dueDate;
  if (newStart && newDue && new Date(newDue) < new Date(newStart))
    return res.status(400).json({ success: false, message: 'Due date cannot be before start date' });

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (priority !== undefined) project.priority = priority;
  if (startDate !== undefined) project.startDate = startDate || null;
  if (dueDate !== undefined) project.dueDate = dueDate || null;
  if (status !== undefined) {
    project.status = status;
    if (status === 'Completed') project.progress = 100;
  }
  if (progress !== undefined && project.status !== 'Completed') project.progress = Math.min(100, Math.max(0, progress));

  await project.save();
  res.json({ success: true, message: 'Project updated', data: { project } });
};

const updateProjectProgress = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

  const { progress } = req.body;
  if (progress === undefined || progress < 0 || progress > 100)
    return res.status(400).json({ success: false, message: 'Progress must be between 0 and 100' });

  project.progress = progress;
  if (progress === 100) project.status = 'Completed';
  await project.save();
  res.json({ success: true, message: 'Progress updated', data: { project } });
};

const updateProjectStatus = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

  const { status } = req.body;
  if (!['Planning', 'In Progress', 'Completed', 'On Hold'].includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });

  project.status = status;
  if (status === 'Completed') project.progress = 100;
  await project.save();
  res.json({ success: true, message: 'Status updated', data: { project } });
};

const deleteProject = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
  await Task.updateMany({ projectId: req.params.id, userId: req.user._id }, { $set: { projectId: null } });
  res.json({ success: true, message: 'Project deleted' });
};

module.exports = { getProjects, getProject, createProject, updateProject, updateProjectProgress, updateProjectStatus, deleteProject };
