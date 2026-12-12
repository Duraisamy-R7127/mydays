const Task = require('../models/Task');
const Project = require('../models/Project');

const getReports = async (req, res) => {
  const userId = req.user._id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [totalTasks, completedTasks, inProgressTasks, todoTasks, overdueTasks] = await Promise.all([
    Task.countDocuments({ userId }),
    Task.countDocuments({ userId, status: 'Completed' }),
    Task.countDocuments({ userId, status: 'In Progress' }),
    Task.countDocuments({ userId, status: 'Todo' }),
    Task.countDocuments({ userId, status: { $ne: 'Completed' }, dueDate: { $lt: today } }),
  ]);

  const [lowPriority, mediumPriority, highPriority] = await Promise.all([
    Task.countDocuments({ userId, priority: 'Low' }),
    Task.countDocuments({ userId, priority: 'Medium' }),
    Task.countDocuments({ userId, priority: 'High' }),
  ]);

  // Weekly data (last 7 days)
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    const [comp, created] = await Promise.all([
      Task.countDocuments({ userId, completedAt: { $gte: day, $lte: dayEnd } }),
      Task.countDocuments({ userId, createdAt: { $gte: day, $lte: dayEnd } }),
    ]);
    weeklyData.push({ day: day.toLocaleDateString('en-US', { weekday: 'short' }), date: day.toISOString().split('T')[0], completed: comp, created });
  }

  // Monthly data (last 6 months)
  const monthlyData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    const [comp, created] = await Promise.all([
      Task.countDocuments({ userId, completedAt: { $gte: d, $lte: end } }),
      Task.countDocuments({ userId, createdAt: { $gte: d, $lte: end } }),
    ]);
    monthlyData.push({ month: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), completed: comp, created });
  }

  const projects = await Project.find({ userId });
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  res.json({
    success: true,
    data: {
      taskStats: { totalTasks, completedTasks, inProgressTasks, todoTasks, overdueTasks, completionRate },
      priorityDistribution: [
        { name: 'Low', value: lowPriority },
        { name: 'Medium', value: mediumPriority },
        { name: 'High', value: highPriority },
      ],
      statusDistribution: [
        { name: 'Todo', value: todoTasks },
        { name: 'In Progress', value: inProgressTasks },
        { name: 'Completed', value: completedTasks },
      ],
      weeklyData,
      monthlyData,
      projectStats: {
        total: projects.length,
        completed: projects.filter((p) => p.status === 'Completed').length,
        inProgress: projects.filter((p) => p.status === 'In Progress').length,
        planning: projects.filter((p) => p.status === 'Planning').length,
        onHold: projects.filter((p) => p.status === 'On Hold').length,
        avgProgress: projects.length > 0 ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0,
      },
    },
  });
};

module.exports = { getReports };
