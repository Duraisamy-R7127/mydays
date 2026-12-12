const Task = require('../models/Task');
const Project = require('../models/Project');

const getCalendar = async (req, res) => {
  const { year, month } = req.query;
  const y = parseInt(year) || new Date().getFullYear();
  const m = parseInt(month) || new Date().getMonth() + 1;

  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));

  const [tasks, projects] = await Promise.all([
    Task.find({ userId: req.user._id, dueDate: { $gte: start, $lte: end } })
      .populate('projectId', 'name').sort({ dueDate: 1 }),
    Project.find({ userId: req.user._id, dueDate: { $gte: start, $lte: end } }).sort({ dueDate: 1 }),
  ]);

  const grouped = {};
  tasks.forEach((t) => {
    const key = new Date(t.dueDate).toISOString().split('T')[0];
    if (!grouped[key]) grouped[key] = { tasks: [], projectDeadlines: [] };
    grouped[key].tasks.push(t);
  });
  projects.forEach((p) => {
    const key = new Date(p.dueDate).toISOString().split('T')[0];
    if (!grouped[key]) grouped[key] = { tasks: [], projectDeadlines: [] };
    grouped[key].projectDeadlines.push(p);
  });

  res.json({ success: true, data: { year: y, month: m, calendar: grouped } });
};

module.exports = { getCalendar };
