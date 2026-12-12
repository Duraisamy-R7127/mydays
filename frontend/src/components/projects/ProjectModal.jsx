import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { projectService } from '../../services';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  name: '',
  description: '',
  priority: 'Medium',
  status: 'Planning',
  startDate: '',
  dueDate: '',
  progress: 0,
};

export default function ProjectModal({ project, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name || '',
        description: project.description || '',
        priority: project.priority || 'Medium',
        status: project.status || 'Planning',
        startDate: project.startDate ? project.startDate.split('T')[0] : '',
        dueDate: project.dueDate ? project.dueDate.split('T')[0] : '',
        progress: project.progress ?? 0,
      });
    }
  }, [project]);

  const set = (k, v) => {
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === 'status' && v === 'Completed') next.progress = 100;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast('Project name is required', 'error');
    if (form.startDate && form.dueDate && new Date(form.dueDate) < new Date(form.startDate)) {
      return toast('Due date cannot be before start date', 'error');
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        startDate: form.startDate || null,
        dueDate: form.dueDate || null,
        progress: Number(form.progress) || 0,
      };
      if (project) {
        await projectService.update(project._id, payload);
        toast('Project updated', 'success');
      } else {
        await projectService.create(payload);
        toast('Project created', 'success');
      }
      onSaved();
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to save project', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={project ? 'Edit Project' : 'New Project'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Saving...' : project ? 'Update' : 'Create'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-group">
          <label className="form-label">Project Name *</label>
          <input placeholder="e.g. Website Redesign" value={form.name} onChange={(e) => set('name', e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea rows={3} placeholder="Optional project scope" value={form.description} onChange={(e) => set('description', e.target.value)} style={{ resize: 'vertical' }} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select value={form.priority} onChange={(e) => set('priority', e.target.value)}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option>Planning</option>
              <option>In Progress</option>
              <option>Completed</option>
              <option>On Hold</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Progress ({form.progress}%)</label>
          <input
            type="range"
            min={0}
            max={100}
            value={form.progress}
            disabled={form.status === 'Completed'}
            onChange={(e) => set('progress', Number(e.target.value))}
            style={{ padding: 0, accentColor: 'var(--accent)', cursor: 'pointer' }}
          />
        </div>
      </form>
    </Modal>
  );
}
