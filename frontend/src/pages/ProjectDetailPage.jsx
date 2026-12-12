import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Plus, Calendar, CheckSquare } from 'lucide-react';
import { projectService, taskService } from '../services';
import { useToast } from '../context/ToastContext';
import ProgressBar from '../components/common/ProgressBar';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ProjectModal from '../components/projects/ProjectModal';
import TaskModal from '../components/tasks/TaskModal';
import { getPriorityBadge, getStatusBadge, formatDate } from '../utils/helpers';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getOne(id);
      setProject(res.data.data.project);
      setTasks(res.data.data.tasks || []);
    } catch {
      toast('Project not found', 'error');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const handleDelete = async () => {
    try {
      await projectService.delete(id);
      toast('Project deleted', 'info');
      navigate('/projects');
    } catch {
      toast('Failed to delete project', 'error');
    }
  };

  const handleProgressChange = async (progress) => {
    try {
      const res = await projectService.updateProgress(id, Number(progress));
      setProject((p) => ({ ...p, ...res.data.data.project }));
      toast('Progress updated', 'success');
    } catch {
      toast('Failed to update progress', 'error');
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await taskService.updateStatus(taskId, status);
      fetchDetail();
    } catch {
      toast('Failed to update task status', 'error');
    }
  };

  if (loading) return <div className="loading-container"><div className="spinner" /></div>;
  if (!project) return null;

  const remaining = Math.max(0, (project.totalTasks || 0) - (project.completedTasks || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/projects')}>
            <ArrowLeft size={15} /> Back
          </button>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Project #{project.projectNumber}</div>
            <h1 className="page-title">{project.name}</h1>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>
            <Edit2 size={14} /> Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={14} /> Delete
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>
            <Plus size={14} /> Add Task
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className={`badge ${getStatusBadge(project.status)}`}>{project.status}</span>
          <span className={`badge ${getPriorityBadge(project.priority)}`}>{project.priority} Priority</span>
        </div>

        {project.description && (
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{project.description}</p>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, padding: '14px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Start Date</div>
            <div style={{ fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Calendar size={14} color="var(--text-secondary)" /> {formatDate(project.startDate)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Due Date</div>
            <div style={{ fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Calendar size={14} color="var(--text-secondary)" /> {formatDate(project.dueDate)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Tasks</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{project.totalTasks || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Completed / Remaining</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
              <span style={{ color: 'var(--success)' }}>{project.completedTasks || 0}</span> / {remaining}
            </div>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>Project Progress</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent)' }}>{project.progress}%</span>
          </div>
          <ProgressBar value={project.progress} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Adjust:</span>
            <input
              type="range"
              min={0}
              max={100}
              value={project.progress}
              onChange={(e) => handleProgressChange(e.target.value)}
              style={{ maxWidth: 240, padding: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>Associated Tasks ({tasks.length})</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowTaskModal(true)}>
            <Plus size={14} /> New Task
          </button>
        </div>

        {tasks.length === 0 ? (
          <div className="empty-state" style={{ padding: '32px 16px' }}>
            <div className="empty-state-icon"><CheckSquare size={36} /></div>
            <h3>No tasks assigned to this project</h3>
            <p>Add a task to start tracking deliverables for {project.name}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tasks.map((t) => (
              <div key={t._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 12, background: 'var(--bg-secondary)', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{t.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    Due: {formatDate(t.dueDate)} {t.category ? `· ${t.category}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`badge ${getPriorityBadge(t.priority)}`}>{t.priority}</span>
                  <select
                    value={t.status}
                    onChange={(e) => handleTaskStatus(t._id, e.target.value)}
                    style={{ width: 'auto', padding: '5px 10px', fontSize: 13 }}
                  >
                    <option>Todo</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showEdit && (
        <ProjectModal
          project={project}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); fetchDetail(); }}
        />
      )}

      {showTaskModal && (
        <TaskModal
          defaultProjectId={id}
          onClose={() => setShowTaskModal(false)}
          onSaved={() => { setShowTaskModal(false); fetchDetail(); }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete Project"
          message={`Are you sure you want to permanently delete "${project.name}"?`}
          confirmLabel="Delete Project"
          onConfirm={handleDelete}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
