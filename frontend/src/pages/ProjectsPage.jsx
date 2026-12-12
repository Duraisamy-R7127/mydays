import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FolderKanban, Edit2, Trash2, Eye, Calendar, RotateCcw } from 'lucide-react';
import { projectService } from '../services';
import { useToast } from '../context/ToastContext';
import ProjectModal from '../components/projects/ProjectModal';
import ProgressBar from '../components/common/ProgressBar';
import { getPriorityBadge, getStatusBadge, formatDate } from '../utils/helpers';

const STATUSES = ['', 'Planning', 'In Progress', 'Completed', 'On Hold'];
const PRIORITIES = ['', 'Low', 'Medium', 'High'];

export default function ProjectsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [deleted, setDeleted] = useState(null);
  const [undoTimer, setUndoTimer] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getAll({
        search,
        status: filterStatus,
        priority: filterPriority,
        sortBy,
        limit: 100,
      });
      setProjects(res.data.data.projects);
    } catch {
      toast('Failed to load projects', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus, filterPriority, sortBy]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleDelete = (project) => {
    if (undoTimer) clearTimeout(undoTimer);
    setDeleted(project);
    setProjects((prev) => prev.filter((p) => p._id !== project._id));
    const timer = setTimeout(async () => {
      try {
        await projectService.delete(project._id);
        toast('Project deleted', 'info');
      } catch {
        setProjects((prev) => [...prev, project]);
        toast('Failed to delete project', 'error');
      }
      setDeleted(null);
    }, 5000);
    setUndoTimer(timer);
  };

  const handleUndo = () => {
    clearTimeout(undoTimer);
    setProjects((prev) => [...prev, deleted]);
    setDeleted(null);
    toast('Delete undone', 'success');
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => { setEditProject(null); setShowModal(true); }}>
          <Plus size={16} /> New Project
        </button>
      </div>

      <div className="tasks-toolbar">
        <div className="search-input-wrap" style={{ flex: 1, minWidth: 180 }}>
          <Search size={15} className="search-icon" />
          <input placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
          <option value="progress">Progress</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 18 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 220 }} />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><FolderKanban size={48} /></div>
          <h3>No projects found</h3>
          <p>Organize your tasks into projects to track milestones and progress</p>
          <button className="btn btn-primary" onClick={() => { setEditProject(null); setShowModal(true); }}>
            <Plus size={16} /> Create Project
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 18 }}>
          {projects.map((project) => {
            const remaining = Math.max(0, (project.totalTasks || 0) - (project.completedTasks || 0));
            const isOverdue = project.dueDate && project.status !== 'Completed' && new Date(project.dueDate) < new Date(new Date().setHours(0, 0, 0, 0));
            return (
              <div key={project._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, transition: 'transform 0.2s, border-color 0.2s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 2 }}>Project #{project.projectNumber}</div>
                    <h3
                      style={{ fontSize: 16, fontWeight: 600, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      onClick={() => navigate(`/projects/${project._id}`)}
                    >
                      {project.name}
                    </h3>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn-icon" title="View Details" onClick={() => navigate(`/projects/${project._id}`)}><Eye size={15} /></button>
                    <button className="btn-icon" title="Edit" onClick={() => { setEditProject(project); setShowModal(true); }}><Edit2 size={15} /></button>
                    <button className="btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(project)}><Trash2 size={15} /></button>
                  </div>
                </div>

                {project.description && (
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {project.description}
                  </p>
                )}

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${getStatusBadge(project.status)}`}>{project.status}</span>
                  <span className={`badge ${getPriorityBadge(project.priority)}`}>{project.priority}</span>
                  {isOverdue && <span className="badge badge-overdue">Overdue</span>}
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Progress</span>
                    <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{project.progress}%</span>
                  </div>
                  <ProgressBar value={project.progress} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 'auto', flexWrap: 'wrap', gap: 8 }}>
                  <span>{project.completedTasks || 0}/{project.totalTasks || 0} tasks ({remaining} left)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> {project.startDate ? `${formatDate(project.startDate)} → ` : ''}{formatDate(project.dueDate)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleted && (
        <div className="undo-bar">
          <span>Deleted "{deleted.name}"</span>
          <button className="btn btn-primary btn-sm" onClick={handleUndo}><RotateCcw size={13} /> Undo</button>
        </div>
      )}

      {showModal && (
        <ProjectModal
          project={editProject}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchProjects(); }}
        />
      )}
    </div>
  );
}
