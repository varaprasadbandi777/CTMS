export default function StatusBadge({ status }) {
  const colors = {
    present: 'badge-present',
    absent: 'badge-absent',
    late: 'badge-late',
    excused: 'badge-excused',
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
    urgent: 'badge-urgent',
  };

  return (
    <span className={`badge-glass ${colors[status] || 'badge-medium'}`}>
      {status}
    </span>
  );
}
