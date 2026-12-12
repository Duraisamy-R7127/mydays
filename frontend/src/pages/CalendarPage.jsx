import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, FolderKanban } from 'lucide-react';
import { calendarService, taskService } from '../services';
import { useToast } from '../context/ToastContext';
import TaskModal from '../components/tasks/TaskModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import { getPriorityBadge, getStatusBadge } from '../utils/helpers';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const toKey = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export default function CalendarPage() {
  const toast = useToast();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [calendarData, setCalendarData] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(toKey(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [detailTask, setDetailTask] = useState(null);
  const [editTask, setEditTask] = useState(null);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await calendarService.get(year, month);
      setCalendarData(res.data.data.calendar || {});
    } catch {
      toast('Failed to load calendar', 'error');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { fetchCalendar(); }, [fetchCalendar]);

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  const goToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth() + 1);
    setSelectedDate(toKey(t.getFullYear(), t.getMonth() + 1, t.getDate()));
  };

  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const todayKey = toKey(now.getFullYear(), now.getMonth() + 1, now.getDate());

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const selectedItems = calendarData[selectedDate] || { tasks: [], projectDeadlines: [] };

  const statusColor = (status) => {
    if (status === 'Completed') return '#34D399';
    if (status === 'In Progress') return '#A855F7';
    return '#FACC15';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calendar</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={goToday}>Today</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="btn btn-secondary btn-sm" onClick={prevMonth}><ChevronLeft size={16} /></button>
            <span style={{ minWidth: 145, textAlign: 'center', fontWeight: 600, fontFamily: 'Sora, sans-serif', fontSize: 15 }}>
              {MONTHS[month - 1]} {year}
            </span>
            <button className="btn btn-secondary btn-sm" onClick={nextMonth}><ChevronRight size={16} /></button>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => { setEditTask(null); setShowTaskModal(true); }}>
            <Plus size={15} /> Add Task
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: 20, alignItems: 'start' }} className="calendar-layout">
        <div className="card" style={{ padding: 16 }}>
          {loading ? (
            <div className="loading-container"><div className="spinner" /></div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }}>
                {DAYS.map((d) => (
                  <div key={d} style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', padding: '6px 0' }}>
                    {d}
                  </div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {cells.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} style={{ minHeight: 86 }} />;
                  const key = toKey(year, month, day);
                  const entry = calendarData[key];
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDate;
                  const tasks = entry?.tasks || [];
                  const projects = entry?.projectDeadlines || [];

                  return (
                    <div
                      key={key}
                      onClick={() => setSelectedDate(key)}
                      style={{
                        minHeight: 86,
                        padding: 8,
                        borderRadius: 12,
                        background: isSelected ? 'rgba(250,204,21,0.14)' : 'var(--bg-secondary)',
                        border: isSelected ? '1px solid var(--accent)' : isToday ? '1px solid var(--info)' : '1px solid transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        transition: 'border-color 0.2s',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{
                          fontSize: 13,
                          fontWeight: isToday ? 700 : 500,
                          color: isToday ? 'var(--accent)' : 'var(--text-primary)',
                        }}>
                          {day}
                        </span>
                        {(tasks.length > 0 || projects.length > 0) && (
                          <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                            {tasks.length + projects.length}
                          </span>
                        )}
                      </div>
                      {tasks.slice(0, 2).map((t) => (
                        <div
                          key={t._id}
                          style={{
                            fontSize: 11,
                            padding: '2px 5px',
                            borderRadius: 4,
                            background: `${statusColor(t.status)}22`,
                            color: statusColor(t.status),
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {t.title}
                        </div>
                      ))}
                      {projects.slice(0, 1).map((p) => (
                        <div
                          key={p._id}
                          style={{
                            fontSize: 11,
                            padding: '2px 5px',
                            borderRadius: 4,
                            background: 'rgba(168,85,247,0.2)',
                            color: '#a855f7',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          ◆ {p.name}
                        </div>
                      ))}
                      {tasks.length + projects.length > 3 && (
                        <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>+{tasks.length + projects.length - 3} more</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Selected Date</div>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>{selectedDate}</h3>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => { setEditTask(null); setShowTaskModal(true); }}>
              <Plus size={14} /> Add
            </button>
          </div>

          {selectedItems.tasks.length === 0 && selectedItems.projectDeadlines.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 10px' }}>
              <div className="empty-state-icon"><CalendarIcon size={32} /></div>
              <p>No tasks or project deadlines on this date</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedItems.projectDeadlines.map((p) => (
                <div key={p._id} style={{ padding: 12, borderRadius: 12, background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#a855f7', marginBottom: 4 }}>
                    <FolderKanban size={13} /> Project Deadline
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{p.status} · {p.progress}%</div>
                </div>
              ))}
              {selectedItems.tasks.map((t) => (
                <div
                  key={t._id}
                  onClick={() => setDetailTask(t)}
                  style={{ padding: 12, borderRadius: 12, background: 'var(--bg-secondary)', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{t.title}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`badge ${getStatusBadge(t.status)}`}>{t.status}</span>
                    <span className={`badge ${getPriorityBadge(t.priority)}`}>{t.priority}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .calendar-layout { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .calendar-layout .card { padding: 10px !important; }
        }
      `}</style>

      {showTaskModal && (
        <TaskModal
          task={editTask}
          defaultDueDate={selectedDate}
          onClose={() => setShowTaskModal(false)}
          onSaved={() => { setShowTaskModal(false); fetchCalendar(); }}
        />
      )}

      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          onClose={() => setDetailTask(null)}
          onEdit={(t) => { setDetailTask(null); setEditTask(t); setShowTaskModal(true); }}
          onDelete={async (t) => {
            try {
              await taskService.delete(t._id);
              toast('Task deleted', 'info');
              setDetailTask(null);
              fetchCalendar();
            } catch {
              toast('Failed to delete task', 'error');
            }
          }}
        />
      )}
    </div>
  );
}
