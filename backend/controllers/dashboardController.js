const Task = require('../models/Task');
const Project = require('../models/Project');
const { getDueStatus, getDaysRemaining } = require('../utils/taskHelpers');

const getDashboard = async (req, res) => {
  const userId = req.user._id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today);
  todayEnd.setHours(23, 59, 59, 999);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const [
    totalTasks, completedTasks, inProgressTasks, todoTasks,
    overdueTasks, dueTodayTasks, totalProjects, activeProjects, completedProjects,
    recentTasks, upcomingTasks, projectsSummary,
  ] = await Promise.all([
    Task.countDocuments({ userId }),
    Task.countDocuments({ userId, status: 'Completed' }),
    Task.countDocuments({ userId, status: 'In Progress' }),
    Task.countDocuments({ userId, status: 'Todo' }),
    Task.countDocuments({ userId, status: { $ne: 'Completed' }, dueDate: { $lt: today } }),
    Task.countDocuments({ userId, status: { $ne: 'Completed' }, dueDate: { $gte: today, $lte: todayEnd } }),
    Project.countDocuments({ userId }),
    Project.countDocuments({ userId, status: { $in: ['Planning', 'In Progress'] } }),
    Project.countDocuments({ userId, status: 'Completed' }),
    Task.find({ userId }).sort({ createdAt: -1 }).limit(5).populate('projectId', 'name'),
    Task.find({ userId, status: { $ne: 'Completed' }, dueDate: { $gte: today, $lte: weekEnd } })
      .sort({ dueDate: 1 }).limit(5).populate('projectId', 'name'),
    Project.find({ userId }).sort({ createdAt: -1 }).limit(5),
  ]);

  // Weekly productivity (last 7 days)
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    const completed = await Task.countDocuments({ userId, completedAt: { $gte: day, $lte: dayEnd } });
    const created = await Task.countDocuments({ userId, createdAt: { $gte: day, $lte: dayEnd } });
    weeklyData.push({
      day: day.toLocaleDateString('en-US', { weekday: 'short' }),
      date: day.toISOString().split('T')[0],
      completed,
      created,
    });
  }

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const formatTask = (t) => ({
    ...t.toObject(),
    dueStatus: getDueStatus(t.dueDate, t.status),
    daysRemaining: getDaysRemaining(t.dueDate, t.status),
  });

  res.json({
    success: true,
    data: {
      stats: {
        totalTasks, completedTasks, inProgressTasks, todoTasks,
        overdueTasks, dueTodayTasks, pendingTasks: todoTasks + inProgressTasks,
        totalProjects, activeProjects, completedProjects, completionRate,
      },
      recentTasks: recentTasks.map(formatTask),
      upcomingTasks: upcomingTasks.map(formatTask),
      projectsSummary,
      weeklyData,
    },
  });
};

module.exports = { getDashboard };
