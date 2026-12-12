const toDayMs = (date, useUTC = false) => {
  const d = new Date(date);
  if (useUTC) return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};

const getDueStatus = (dueDate, status) => {
  if (status === 'Completed') return 'done';
  if (!dueDate) return null;
  const todayMs = toDayMs(new Date(), false);
  const dueMs = toDayMs(dueDate, true);
  const diff = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'due-today';
  if (diff <= 7) return 'this-week';
  return 'on-track';
};

const getDaysRemaining = (dueDate, status) => {
  if (status === 'Completed' || !dueDate) return null;
  const todayMs = toDayMs(new Date(), false);
  const dueMs = toDayMs(dueDate, true);
  return Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
};

module.exports = { getDueStatus, getDaysRemaining };
