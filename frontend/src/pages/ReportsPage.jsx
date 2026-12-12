import { useEffect, useState } from 'react';
import { CheckSquare, TrendingUp, Clock, AlertTriangle, FolderKanban } from 'lucide-react';
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import { reportService } from '../services';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/common/ProgressBar';

const PRIORITY_COLORS = ['#34D399', '#FBBF24', '#F87171'];
const STATUS_COLORS = ['#94a3b8', '#60A5FA', '#34D399'];

export default function ReportsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('both');

  useEffect(() => {
    reportService.get()
      .then((res) => setData(res.data.data))
      .catch(() => toast('Failed to load reports', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-container"><div className="spinner" /></div>;

  const { taskStats, priorityDistribution, statusDistribution, weeklyData, monthlyData, projectStats } = data || {};
  const pending = (taskStats?.todoTasks || 0) + (taskStats?.inProgressTasks || 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Reports & Analytics</h1>
        <div className="view-toggle">
          <button className={range === 'both' ? 'active' : ''} onClick={() => setRange('both')}>All</button>
          <button className={range === 'weekly' ? 'active' : ''} onClick={() => setRange('weekly')}>Weekly</button>
          <button className={range === 'monthly' ? 'active' : ''} onClick={() => setRange('monthly')}>Monthly</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
            <CheckSquare size={16} color="#3b82f6" /> Total Tasks
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Sora, sans-serif', marginTop: 8 }}>{taskStats?.totalTasks || 0}</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
            <TrendingUp size={16} color="#22c55e" /> Completed
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Sora, sans-serif', marginTop: 8 }}>{taskStats?.completedTasks || 0}</div>
          <div style={{ fontSize: 12, color: 'var(--accent)' }}>{taskStats?.completionRate || 0}% completion rate</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
            <Clock size={16} color="#f59e0b" /> Pending
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Sora, sans-serif', marginTop: 8 }}>{pending}</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', fontSize: 13 }}>
            <AlertTriangle size={16} color="#ef4444" /> Overdue
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Sora, sans-serif', marginTop: 8, color: taskStats?.overdueTasks > 0 ? 'var(--danger)' : 'inherit' }}>
            {taskStats?.overdueTasks || 0}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {(range === 'both' || range === 'weekly') && (
          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 16 }}>Weekly Productivity</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weeklyData || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Completed" fill="#FACC15" radius={[4, 4, 0, 0]} />
                <Bar dataKey="created" name="Created" fill="#A855F7" radius={[4, 4, 0, 0]} opacity={0.82} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {(range === 'both' || range === 'monthly') && (
          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 16 }}>Monthly Productivity (6 Months)</h3>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthlyData || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#FACC15" fill="#FACC15" fillOpacity={0.22} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#A855F7" fill="#A855F7" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 16 }}>Priority Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={priorityDistribution || []} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {(priorityDistribution || []).map((_, idx) => (
                  <Cell key={idx} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 16 }}>Task Status Distribution</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusDistribution || []} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {(statusDistribution || []).map((_, idx) => (
                  <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderKanban size={18} color="var(--accent)" />
            <h3 style={{ fontSize: 16 }}>Project Progress Overview</h3>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Average Progress</span>
              <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{projectStats?.avgProgress || 0}%</span>
            </div>
            <ProgressBar value={projectStats?.avgProgress || 0} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
            <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-secondary)' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Total Projects</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{projectStats?.total || 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-secondary)' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Completed</div>
              <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--success)' }}>{projectStats?.completed || 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-secondary)' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>In Progress</div>
              <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--info)' }}>{projectStats?.inProgress || 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-secondary)' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Planning / Hold</div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{(projectStats?.planning || 0) + (projectStats?.onHold || 0)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
