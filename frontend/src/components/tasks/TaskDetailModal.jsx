import Modal from '../common/Modal';
import { Edit2, Trash2, Calendar, Tag, FolderKanban, Flag } from 'lucide-react';
import { getPriorityBadge, getStatusBadge, getDueStatusBadge, getDueStatusLabel, formatDate } from '../../utils/helpers';

export default function TaskDetailModal({ task, onClose, onEdit, onDelete }) {
  return (
    <Modal title="Task Details" onClose={onClose}
      footer={<>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(task)}><Trash2 size={14} /> Delete</button>
        <button className="btn btn-secondary" onClick={onClose}>Close</button>
        <button className="btn btn-primary" onClick={() => onEdit(task)}><Edit2 size={14} /> Edit</button>
      </>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>{task.title}</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className={`badge ${getPriorityBadge(task.priority)}`}>{task.priority}</span>
            <span className={`badge ${getStatusBadge(task.status)}`}>{task.status}</span>
            {task.dueStatus && task.dueStatus !== 'done' && (
              <span className={`badge ${getDueStatusBadge(task.dueStatus)}`}>{getDueStatusLabel(task.dueStatus)}</span>
            )}
          </div>
        </div>

        {task.description && (
          <div>
            <div className="form-label" style={{ marginBottom: 6 }}>Description</div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{task.description}</p>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={15} color="var(--text-secondary)" />
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Due Date</div>
              <div style={{ fontSize: 14 }}>{formatDate(task.dueDate)}</div>
            </div>
          </div>
          {task.category && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tag size={15} color="var(--text-secondary)" />
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Category</div>
                <div style={{ fontSize: 14 }}>{task.category}</div>
              </div>
            </div>
          )}
          {task.projectId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderKanban size={15} color="var(--text-secondary)" />
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Project</div>
                <div style={{ fontSize: 14 }}>{task.projectId?.name || '—'}</div>
              </div>
            </div>
          )}
          {task.daysRemaining !== null && task.daysRemaining !== undefined && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flag size={15} color="var(--text-secondary)" />
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Days Remaining</div>
                <div style={{ fontSize: 14, color: task.daysRemaining < 0 ? 'var(--danger)' : task.daysRemaining === 0 ? 'var(--warning)' : 'var(--text-primary)' }}>
                  {task.daysRemaining < 0 ? `${Math.abs(task.daysRemaining)} days overdue` : task.daysRemaining === 0 ? 'Due today' : `${task.daysRemaining} days`}
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          Created: {formatDate(task.createdAt)} · Task #{task.taskNumber}
        </div>
      </div>
    </Modal>
  );
}
