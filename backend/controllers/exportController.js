const Task = require('../models/Task');
const Project = require('../models/Project');
const Counter = require('../models/Counter');

const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

const exportTasksCSV = async (req, res) => {
  const tasks = await Task.find({ userId: req.user._id }).populate('projectId', 'name');
  const headers = ['Task#', 'Title', 'Description', 'Priority', 'Status', 'Due Date', 'Category', 'Project', 'Created'];
  const rows = tasks.map((t) => [
    t.taskNumber, csvCell(t.title), csvCell(t.description), t.priority, t.status,
    t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : '',
    csvCell(t.category), csvCell(t.projectId?.name), new Date(t.createdAt).toISOString().split('T')[0],
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=tasks.csv');
  res.send(csv);
};

const exportProjectsCSV = async (req, res) => {
  const projects = await Project.find({ userId: req.user._id });
  const headers = ['Project#', 'Name', 'Description', 'Priority', 'Status', 'Start Date', 'Due Date', 'Progress', 'Created'];
  const rows = projects.map((p) => [
    p.projectNumber, csvCell(p.name), csvCell(p.description), p.priority, p.status,
    p.startDate ? new Date(p.startDate).toISOString().split('T')[0] : '',
    p.dueDate ? new Date(p.dueDate).toISOString().split('T')[0] : '',
    `${p.progress}%`, new Date(p.createdAt).toISOString().split('T')[0],
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=projects.csv');
  res.send(csv);
};

const exportBackup = async (req, res) => {
  const [tasks, projects] = await Promise.all([
    Task.find({ userId: req.user._id }),
    Project.find({ userId: req.user._id }),
  ]);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename=mydays-backup.json');
  res.json({ version: '1.0', exportedAt: new Date().toISOString(), tasks, projects });
};

const importBackup = async (req, res) => {
  const { tasks, projects } = req.body;
  if (!Array.isArray(tasks) || !Array.isArray(projects)) {
    return res.status(400).json({ success: false, message: 'Invalid backup file' });
  }

  let taskCount = 0, projectCount = 0;

  for (const p of projects) {
    if (!p?.name) continue;
    const exists = await Project.findOne({ userId: req.user._id, name: p.name, createdAt: p.createdAt });
    if (!exists) {
      const projectNumber = await Counter.getNextSequence(`project_${req.user._id}`);
      await Project.create({
        userId: req.user._id,
        projectNumber,
        name: p.name,
        description: p.description || '',
        priority: ['Low', 'Medium', 'High'].includes(p.priority) ? p.priority : 'Medium',
        status: ['Planning', 'In Progress', 'Completed', 'On Hold'].includes(p.status) ? p.status : 'Planning',
        startDate: p.startDate || null,
        dueDate: p.dueDate || null,
        progress: typeof p.progress === 'number' ? Math.min(100, Math.max(0, p.progress)) : 0,
      });
      projectCount++;
    }
  }

  for (const t of tasks) {
    if (!t?.title) continue;
    const exists = await Task.findOne({ userId: req.user._id, title: t.title, createdAt: t.createdAt });
    if (!exists) {
      const taskNumber = await Counter.getNextSequence(`task_${req.user._id}`);
      const status = ['Todo', 'In Progress', 'Completed'].includes(t.status) ? t.status : 'Todo';
      await Task.create({
        userId: req.user._id,
        taskNumber,
        title: t.title,
        description: t.description || '',
        priority: ['Low', 'Medium', 'High'].includes(t.priority) ? t.priority : 'Medium',
        status,
        dueDate: t.dueDate || null,
        category: t.category || '',
        projectId: null,
        completedAt: status === 'Completed' ? (t.completedAt || new Date()) : null,
      });
      taskCount++;
    }
  }

  res.json({ success: true, message: `Imported ${taskCount} tasks and ${projectCount} projects` });
};

module.exports = { exportTasksCSV, exportProjectsCSV, exportBackup, importBackup };
