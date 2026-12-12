import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { taskService, projectService } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = { title: '', description: '', priority: 'Medium', status: 'Todo', dueDate: '', category: '', projectId: '' };

export default function TaskModal({ task, defaultDueDate = '', defaultProjectId = '', onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ ...EMPTY, dueDate: defaultDueDate, projectId: defaultProjectId });
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    projectService.getAll({ limit: 100 }).then((r) => setProjects(r.data.data.projects)).catch(() => {});
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'Medium',
        status: task.status || 'Todo',
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
        category: task.category || '',
        projectId: task.projectId?._id || task.projectId || '',
      });
    } else {
      setForm({ ...EMPTY, dueDate: defaultDueDate, projectId: defaultProjectId });
    }
  }, [task, defaultDueDate, defaultProjectId]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast('Title is required', 'error');
    setLoading(true);
    try {
      const payload = { ...form, projectId: form.projectId || null, dueDate: form.dueDate || null };
      if (task) {
        await taskService.update(task._id, payload);
        toast('Task updated', 'success');
      } else {
        await taskService.create(payload);
        toast('Task created', 'success');
      }
      onSaved();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to save task', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={task ? 'Edit Task' : 'New Task'} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>{loading ? 'Saving...' : task ? 'Update' : 'Create'}</button>
      </>}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input placeholder="Task title" value={form.title} onChange={(e) => set('title', e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea rows={3} placeholder="Optional description" value={form.description} onChange={(e) => set('description', e.target.value)} style={{ resize: 'vertical' }} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select value={form.priority} onChange={(e) => set('priority', e.target.value)}>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option>Todo</option><option>In Progress</option><option>Completed</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <input placeholder="e.g. Design, Dev" value={form.category} onChange={(e) => set('category', e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Project</label>
          <select value={form.projectId} onChange={(e) => set('projectId', e.target.value)}>
            <option value="">No project</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
      </form>
    </Modal>
  );
}
