import { FiLoader } from 'react-icons/fi';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="loading-center" style={{ flexDirection: 'column', gap: '1rem' }}>
      <div className="spinner-glass" />
      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{message}</span>
    </div>
  );
}
