const Task = require('../models/Task');
const Project = require('../models/Project');
const Counter = require('../models/Counter');

const SAMPLE_TASKS = [
  { title: 'Design landing page mockup', description: 'Create wireframes and mockups for the new landing page', priority: 'High', status: 'In Progress', category: 'Design', dueDate: new Date(Date.now() + 3 * 86400000) },
  { title: 'Write project documentation', description: 'Document all API endpoints and usage examples', priority: 'Medium', status: 'Todo', category: 'Documentation', dueDate: new Date(Date.now() + 7 * 86400000) },
  { title: 'Fix login page bug', description: 'Resolve the authentication issue on mobile devices', priority: 'High', status: 'Completed', category: 'Development', dueDate: new Date(Date.now() - 2 * 86400000) },
  { title: 'Review pull requests', description: 'Review and merge pending pull requests from the team', priority: 'Medium', status: 'Todo', category: 'Development', dueDate: new Date(Date.now() + 1 * 86400000) },
  { title: 'Update dependencies', description: 'Update all npm packages to their latest stable versions', priority: 'Low', status: 'Todo', category: 'Maintenance', dueDate: new Date(Date.now() + 14 * 86400000) },
  { title: 'Conduct user interviews', description: 'Interview 5 users to gather feedback on the new features', priority: 'High', status: 'Todo', category: 'Research', dueDate: new Date(Date.now() + 5 * 86400000) },
  { title: 'Set up CI/CD pipeline', description: 'Configure automated testing and deployment pipeline', priority: 'Medium', status: 'In Progress', category: 'DevOps', dueDate: new Date(Date.now() + 10 * 86400000) },
  { title: 'Create email templates', description: 'Design and code responsive email templates', priority: 'Low', status: 'Completed', category: 'Design', dueDate: new Date(Date.now() - 5 * 86400000) },
];

const SAMPLE_PROJECTS = [
  { name: 'Website Redesign', description: 'Complete overhaul of the company website with modern design', priority: 'High', status: 'In Progress', progress: 45, startDate: new Date(Date.now() - 30 * 86400000), dueDate: new Date(Date.now() + 30 * 86400000) },
  { name: 'Mobile App Development', description: 'Build a cross-platform mobile application', priority: 'High', status: 'Planning', progress: 10, startDate: new Date(Date.now() - 7 * 86400000), dueDate: new Date(Date.now() + 90 * 86400000) },
  { name: 'Marketing Campaign Q1', description: 'Plan and execute Q1 digital marketing campaign', priority: 'Medium', status: 'Completed', progress: 100, startDate: new Date(Date.now() - 60 * 86400000), dueDate: new Date(Date.now() - 10 * 86400000) },
];

const createSampleData = async (req, res) => {
  const userId = req.user._id;
  const existingSample = await Task.findOne({ userId, isSample: true });
  if (existingSample) return res.status(400).json({ success: false, message: 'Sample data already exists' });

  const createdProjects = [];
  for (const p of SAMPLE_PROJECTS) {
    const projectNumber = await Counter.getNextSequence(`project_${userId}`);
    const proj = await Project.create({ ...p, userId, projectNumber, isSample: true });
    createdProjects.push(proj);
  }

  for (let i = 0; i < SAMPLE_TASKS.length; i++) {
    const taskNumber = await Counter.getNextSequence(`task_${userId}`);
    const projectId = i < 3 ? createdProjects[0]._id : i < 6 ? createdProjects[1]._id : null;
    await Task.create({
      ...SAMPLE_TASKS[i], userId, taskNumber, isSample: true, projectId,
      completedAt: SAMPLE_TASKS[i].status === 'Completed' ? new Date() : null,
    });
  }

  res.status(201).json({ success: true, message: 'Sample data created successfully' });
};

const deleteSampleData = async (req, res) => {
  const userId = req.user._id;
  const [tasks, projects] = await Promise.all([
    Task.deleteMany({ userId, isSample: true }),
    Project.deleteMany({ userId, isSample: true }),
  ]);
  res.json({ success: true, message: `Removed ${tasks.deletedCount} sample tasks and ${projects.deletedCount} sample projects` });
};

module.exports = { createSampleData, deleteSampleData };
