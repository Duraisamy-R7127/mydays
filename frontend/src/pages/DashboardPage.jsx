import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Clock, AlertTriangle, FolderKanban, Plus, TrendingUp, Calendar } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { dashboardService, reportService } from '../services';
import ProgressBar from '../components/common/ProgressBar';
import TaskModal from '../components/tasks/TaskModal';
import ProjectModal from '../components/projects/ProjectModal';
import { getStatusBadge, getDueStatusBadge, getDueStatusLabel, formatDate } from '../utils/helpers';
import '../styles/dashboard.css';

const PRIORITY_COLORS = ['#34D399', '#FBBF24', '#F87171'];

const StatCard = ({ icon: Icon, value, label, color, sub }) => (
  <div className="stat-card">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span className="stat-label">{label}</span>
      <div className="stat-icon" style={{ background: `${color}1f`, marginBottom: 0 }}>
        <Icon size={18} color={color} />
      </div>
    </div>
    <div className="stat-value" style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [priorityDist, setPriorityDist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, repRes] = await Promise.all([
        dashboardService.get(),
        reportService.get().catch(() => null),
      ]);
      setData(dashRes.data.data);
      if (repRes?.data?.data?.priorityDistribution) {
        setPriorityDist(repRes.data.data.priorityDistribution);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="skeleton" style={{ height: 96 }} />
        <div className="dashboard-grid">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>
        <div className="dashboard-row-3">
          <div className="skeleton" style={{ height: 260 }} />
          <div className="skeleton" style={{ height: 260 }} />
        </div>
      </div>
    );
  }

  const { stats, recentTasks, upcomingTasks, projectsSummary, weeklyData } = data || {};
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const greeting = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';
  const hasPriorityData = priorityDist.some((p) => p.value > 0);

  return (
    <div>
      <div className="welcome-banner">
        <div className="welcome-text">
          <h2>Good {greeting}, {user?.name?.split(' ')[0]}!</h2>
          <p>{today} · Focus on what moves the needle today.</p>
        </div>
        <div className="welcome-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setShowProjectModal(true)}>
            <Plus size={15} /> New Project
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>
            <Plus size={15} /> Quick Add Task
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        <StatCard icon={CheckSquare} value={stats?.totalTasks || 0} label="Total Tasks" color="#60A5FA" sub="All tracked tasks" />
        <StatCard icon={TrendingUp} value={stats?.completedTasks || 0} label="Completed" color="#34D399" sub={`${stats?.completionRate || 0}% completion rate`} />
        <StatCard icon={Clock} value={stats?.pendingTasks || 0} label="Pending" color="#FBBF24" sub={`${stats?.inProgressTasks || 0} in progress`} />
        <StatCard icon={AlertTriangle} value={stats?.overdueTasks || 0} label="Overdue" color="#F87171" sub={`${stats?.dueTodayTasks || 0} due today`} />
        <StatCard icon={FolderKanban} value={stats?.activeProjects || 0} label="Active Projects" color="#a855f7" sub={`${stats?.totalProjects || 0} total projects`} />
      </div>

      <div className="dashboard-row-3">
        <div className="card">
          <div className="section-header">
            <span className="section-title">Weekly Productivity</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reports')}>Full report</button>
          </div>
          {weeklyData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={weeklyData} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Completed" fill="#FACC15" radius={[4, 4, 0, 0]} />
                <Bar dataKey="created" name="Created" fill="#A855F7" radius={[4, 4, 0, 0]} opacity={0.82} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <p>No activity data yet</p>
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div className="section-header">
            <span className="section-title">Completion & Priority</span>
          </div>
          <div style={{ textAlign: 'center', padding: '6px 0 12px' }}>
            <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--accent)', fontFamily: 'Sora, sans-serif', fontVariantNumeric: 'tabular-nums' }}>
              {stats?.completionRate || 0}%
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>Overall completion rate</div>
            <ProgressBar value={stats?.completionRate || 0} />
          </div>
          {hasPriorityData ? (
            <ResponsiveContainer width="100%" height={120}>
              <PieChart>
                <Pie data={priorityDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={28} outerRadius={46} paddingAngle={3}>
                  {priorityDist.map((_, idx) => <Cell key={idx} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border)', fontSize: 13 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Due Today: <strong style={{ color: 'var(--text-primary)' }}>{stats?.dueTodayTasks || 0}</strong></span>
              <span style={{ color: 'var(--text-secondary)' }}>In Progress: <strong style={{ color: 'var(--info)' }}>{stats?.inProgressTasks || 0}</strong></span>
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-row">
        <div className="card">
          <div className="section-header">
            <span className="section-title">Recent Tasks</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>View all</button>
          </div>
          {recentTasks?.length > 0 ? recentTasks.map((task) => (
            <div key={task._id} className="task-list-item" style={{ cursor: 'pointer' }} onClick={() => navigate('/tasks')}>
              <div className="task-dot" style={{ background: task.priority === 'High' ? '#F87171' : task.priority === 'Medium' ? '#FBBF24' : '#34D399' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(task.dueDate)}</div>
              </div>
              <span className={`badge ${getStatusBadge(task.status)}`}>{task.status}</span>
            </div>
          )) : (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <p>No tasks yet</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <span className="section-title">Upcoming Deadlines</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/calendar')}>
              <Calendar size={14} /> Calendar
            </button>
          </div>
          {upcomingTasks?.length > 0 ? upcomingTasks.map((task) => (
            <div key={task._id} className="task-list-item" style={{ cursor: 'pointer' }} onClick={() => navigate('/calendar')}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(task.dueDate)}</div>
              </div>
              {task.dueStatus && <span className={`badge ${getDueStatusBadge(task.dueStatus)}`}>{getDueStatusLabel(task.dueStatus)}</span>}
            </div>
          )) : (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <p>No upcoming deadlines</p>
            </div>
          )}
        </div>
      </div>

      {projectsSummary?.length > 0 && (
        <div className="card">
          <div className="section-header">
            <span className="section-title">Project Progress</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>View all</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {projectsSummary.map((p) => (
              <div
                key={p._id}
                className="project-progress-item"
                style={{ background: 'var(--bg-secondary)', borderRadius: 12, padding: 16, cursor: 'pointer', marginBottom: 0 }}
                onClick={() => navigate(`/projects/${p._id}`)}
              >
                <div className="project-progress-header">
                  <span className="project-progress-name">{p.name}</span>
                  <span className="project-progress-pct">{p.progress}%</span>
                </div>
                <ProgressBar value={p.progress} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                  <span className={`badge ${getStatusBadge(p.status)}`}>{p.status}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(p.dueDate)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showTaskModal && (
        <TaskModal
          onClose={() => setShowTaskModal(false)}
          onSaved={() => { setShowTaskModal(false); loadDashboard(); }}
        />
      )}

      {showProjectModal && (
        <ProjectModal
          onClose={() => setShowProjectModal(false)}
          onSaved={() => { setShowProjectModal(false); loadDashboard(); }}
        />
      )}
    </div>
  );
}
