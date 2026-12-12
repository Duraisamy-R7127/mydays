export const getPriorityBadge = (priority) => {
  const map = { High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' };
  return map[priority] || 'badge-low';
};

export const getStatusBadge = (status) => {
  const map = { 'Todo': 'badge-todo', 'In Progress': 'badge-inprogress', 'Completed': 'badge-completed', 'Planning': 'badge-planning', 'On Hold': 'badge-onhold' };
  return map[status] || 'badge-todo';
};

export const getDueStatusBadge = (dueStatus) => {
  const map = { overdue: 'badge-overdue', 'due-today': 'badge-duetoday', 'this-week': 'badge-thisweek', 'on-track': 'badge-ontrack' };
  return map[dueStatus] || '';
};

export const getDueStatusLabel = (dueStatus) => {
  const map = { overdue: 'Overdue', 'due-today': 'Due Today', 'this-week': 'This Week', 'on-track': 'On Track', done: 'Done' };
  return map[dueStatus] || '';
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
};
