export default function ProgressBar({ value, color }) {
  return (
    <div className="progress-bar">
      <div
        className="progress-fill"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color || 'var(--accent)' }}
      />
    </div>
  );
}
