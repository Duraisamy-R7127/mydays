import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, List, LayoutGrid, Edit2, Trash2, Eye, RotateCcw, FolderKanban } from 'lucide-react';
import { taskService } from '../services';
import { useToast } from '../context/ToastContext';
import TaskModal from '../components/tasks/TaskModal';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import { getPriorityBadge, getStatusBadge, getDueStatusBadge, getDueStatusLabel, formatDate } from '../utils/helpers';
import '../styles/tasks.css';

const STATUSES = ['', 'Todo', 'In Progress', 'Completed'];
const PRIORITIES = ['', 'Low', 'Medium', 'High'];

export default function TasksPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearch(q);
  }, [searchParams]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [deleted, setDeleted] = useState(null);
  const [undoTimer, setUndoTimer] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taskService.getAll({ search, status: filterStatus, priority: filterPriority, sortBy, limit: 100 });
      setTasks(res.data.data.tasks);
    } catch { toast('Failed to load tasks', 'error'); }
    finally { setLoading(false); }
  }, [search, filterStatus, filterPriority, sortBy]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleDelete = (task) => {
    if (undoTimer) clearTimeout(undoTimer);
    setDeleted(task);
    setTasks((prev) => prev.filter((t) => t._id !== task._id));
    const timer = setTimeout(async () => {
      try { await taskService.delete(task._id); toast('Task deleted', 'info'); }
      catch { setTasks((prev) => [...prev, task]); toast('Delete failed', 'error'); }
      setDeleted(null);
    }, 5000);
    setUndoTimer(timer);
  };

  const handleUndo = () => {
    clearTimeout(undoTimer);
    setTasks((prev) => [...prev, deleted]);
    setDeleted(null);
    toast('Delete undone', 'success');
  };

  const handleStatusChange = async (task, status) => {
    try {
      const res = await taskService.updateStatus(task._id, status);
      setTasks((prev) => prev.map((t) => t._id === task._id ? res.data.data.task : t));
    } catch { toast('Failed to update status', 'error'); }
  };

  const handleDropOnCol = async (status) => {
    setDragOverCol(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t._id === draggedTaskId);
    setDraggedTaskId(null);
    if (task && task.status !== status) {
      await handleStatusChange(task, status);
      toast(`Moved to ${status}`, 'success');
    }
  };

  const kanbanCols = [
    { status: 'Todo', color: '#94a3b8' },
    { status: 'In Progress', color: '#60A5FA' },
    { status: 'Completed', color: '#34D399' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => { setEditTask(null); setShowModal(true); }}>
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="tasks-toolbar">
        <div className="search-input-wrap" style={{ flex: 1, minWidth: 180 }}>
          <Search size={15} className="search-icon" />
          <input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          {STATUSES.filter(Boolean).map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
          <option value="">All Priority</option>
          {PRIORITIES.filter(Boolean).map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="createdAt">Newest</option>
          <option value="dueDate">Due Date</option>
          <option value="priority">Priority</option>
        </select>
        <div className="view-toggle">
          <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={15} /> List</button>
          <button className={view === 'kanban' ? 'active' : ''} onClick={() => setView('kanban')}><LayoutGrid size={15} /> Kanban</button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 64 }} />)}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Plus size={48} /></div>
          <h3>No tasks found</h3>
          <p>Create your first task to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Create Task</button>
        </div>
      ) : view === 'list' ? (
        <>
          <div className="card desktop-task-table" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="task-list-table">
              <thead>
                <tr>
                  <th>Title</th><th>Priority</th><th>Status</th><th>Due Date</th><th>Category</th><th>Project</th><th></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id}>
                    <td>
                      <div style={{ fontWeight: 500, cursor: 'pointer' }} onClick={() => setDetailTask(task)}>{task.title}</div>
                      {task.description && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 280, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {task.description}
                        </div>
                      )}
                      {task.dueStatus && task.dueStatus !== 'done' && (
                        <span className={`badge ${getDueStatusBadge(task.dueStatus)}`} style={{ marginTop: 4 }}>{getDueStatusLabel(task.dueStatus)}</span>
                      )}
                    </td>
                    <td><span className={`badge ${getPriorityBadge(task.priority)}`}>{task.priority}</span></td>
                    <td>
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task, e.target.value)}
                        style={{ width: 'auto', padding: '4px 8px', fontSize: 13 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option>Todo</option><option>In Progress</option><option>Completed</option>
                      </select>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{formatDate(task.dueDate)}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{task.category || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{task.projectId?.name || '—'}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn-icon" title="View" onClick={() => setDetailTask(task)}><Eye size={15} /></button>
                        <button className="btn-icon" title="Edit" onClick={() => { setEditTask(task); setShowModal(true); }}><Edit2 size={15} /></button>
                        <button className="btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(task)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-task-list">
            {tasks.map((task) => (
              <div key={task._id} className="task-card" onClick={() => setDetailTask(task)}>
                <div className="task-card-header">
                  <span className="task-card-title">{task.title}</span>
                  <div className="task-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="btn-icon" onClick={() => { setEditTask(task); setShowModal(true); }}><Edit2 size={14} /></button>
                    <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(task)}><Trash2 size={14} /></button>
                  </div>
                </div>
                {task.description && <div className="task-card-desc">{task.description}</div>}
                <div className="task-card-meta">
                  <span className={`badge ${getPriorityBadge(task.priority)}`}>{task.priority}</span>
                  <span className={`badge ${getStatusBadge(task.status)}`}>{task.status}</span>
                  {task.dueDate && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(task.dueDate)}</span>}
                  {task.projectId?.name && (
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <FolderKanban size={12} /> {task.projectId.name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="kanban-board">
          {kanbanCols.map(({ status, color }) => {
            const colTasks = tasks.filter((t) => t.status === status);
            return (
              <div
                key={status}
                className={`kanban-col ${dragOverCol === status ? 'drag-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOverCol(status); }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => handleDropOnCol(status)}
              >
                <div className="kanban-col-header">
                  <span className="kanban-col-title" style={{ color }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
                    {status}
                  </span>
                  <span className="kanban-col-count">{colTasks.length}</span>
                </div>
                <div className="kanban-tasks">
                  {colTasks.map((task) => (
                    <div
                      key={task._id}
                      className="task-card"
                      draggable
                      onDragStart={() => setDraggedTaskId(task._id)}
                      onDragEnd={() => { setDraggedTaskId(null); setDragOverCol(null); }}
                      onClick={() => setDetailTask(task)}
                    >
                      <div className="task-card-header">
                        <span className="task-card-title">{task.title}</span>
                        <div className="task-card-actions" onClick={(e) => e.stopPropagation()}>
                          <button className="btn-icon" onClick={() => { setEditTask(task); setShowModal(true); }}><Edit2 size={14} /></button>
                          <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(task)}><Trash2 size={14} /></button>
                        </div>
                      </div>
                      {task.description && <div className="task-card-desc">{task.description}</div>}
                      <div className="task-card-meta">
                        <span className={`badge ${getPriorityBadge(task.priority)}`}>{task.priority}</span>
                        {task.dueDate && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(task.dueDate)}</span>}
                        {task.dueStatus && task.dueStatus !== 'done' && (
                          <span className={`badge ${getDueStatusBadge(task.dueStatus)}`}>{getDueStatusLabel(task.dueStatus)}</span>
                        )}
                      </div>
                      {task.projectId?.name && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <FolderKanban size={12} /> {task.projectId.name}
                        </div>
                      )}
                      <div style={{ marginTop: 10 }}>
                        <select
                          value={task.status}
                          onChange={(e) => { e.stopPropagation(); handleStatusChange(task, e.target.value); }}
                          onClick={(e) => e.stopPropagation()}
                          style={{ width: '100%', padding: '5px 8px', fontSize: 12 }}
                        >
                          <option>Todo</option><option>In Progress</option><option>Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleted && (
        <div className="undo-bar">
          <span>Task deleted</span>
          <button className="btn btn-secondary btn-sm" onClick={handleUndo}><RotateCcw size={14} /> Undo</button>
        </div>
      )}

      {showModal && (
        <TaskModal
          task={editTask}
          onClose={() => { setShowModal(false); setEditTask(null); }}
          onSaved={() => { setShowModal(false); setEditTask(null); fetchTasks(); }}
        />
      )}

      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          onClose={() => setDetailTask(null)}
          onEdit={(t) => { setDetailTask(null); setEditTask(t); setShowModal(true); }}
          onDelete={(t) => { setDetailTask(null); handleDelete(t); }}
        />
      )}
    </div>
  );
}
