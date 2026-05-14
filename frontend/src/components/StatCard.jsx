export default function StatCard({ label, value, icon, color = 'purple', trend }) {
  return (
    <div className={`stat-card ${color}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div className="stat-icon">{icon}</div>
        {trend && <span style={{ fontSize: '0.8rem', color: trend > 0 ? 'var(--success)' : 'var(--danger)' }}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </span>}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
