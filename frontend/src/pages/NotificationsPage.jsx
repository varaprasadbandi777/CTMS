import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { toast } from 'react-toastify';
import { FiBell, FiSend, FiCheck, FiAlertCircle } from 'react-icons/fi';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', notification_type: 'general', priority: 'medium', target_role: '' });

  const canSend = user?.role === 'admin' || user?.role === 'teacher';

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = () => {
    api.get('/notifications/').then(res => {
      setNotifications(res.data.results || res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/mark_read/`);
    fetchNotifications();
  };

  const sendNotification = async (e) => {
    e.preventDefault();
    try {
      await api.post('/notifications/', form);
      toast.success('Notification sent!');
      setShowForm(false);
      setForm({ title: '', message: '', notification_type: 'general', priority: 'medium', target_role: '' });
      fetchNotifications();
    } catch {
      toast.error('Failed to send');
    }
  };

  const priorityColors = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high', urgent: 'badge-urgent' };
  const typeIcons = { general: <FiBell />, attendance: <FiAlertCircle />, marks: <FiCheck />, timetable: <FiBell />, announcement: <FiSend /> };

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiBell style={{ marginRight: 8 }} /> Notifications</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Stay updated with announcements and alerts</p>
        </div>
        {canSend && (
          <button className="btn-primary-glass" onClick={() => setShowForm(!showForm)}>
            <FiSend /> Send Notification
          </button>
        )}
      </div>

      {/* Send Form */}
      {showForm && (
        <div className="glass-card animate-in" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>New Notification</h6>
          <form onSubmit={sendNotification}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label-glass">Title</label>
                <input type="text" className="form-control-glass" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="col-md-3">
                <label className="form-label-glass">Type</label>
                <select className="form-control-glass" value={form.notification_type} onChange={e => setForm({ ...form, notification_type: e.target.value })}>
                  <option value="general">General</option>
                  <option value="attendance">Attendance Alert</option>
                  <option value="marks">Marks Update</option>
                  <option value="timetable">Timetable Change</option>
                  <option value="announcement">Announcement</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label-glass">Priority</label>
                <select className="form-control-glass" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div className="col-md-9">
                <label className="form-label-glass">Message</label>
                <textarea className="form-control-glass" rows={3} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required />
              </div>
              <div className="col-md-3">
                <label className="form-label-glass">Target Role</label>
                <select className="form-control-glass" value={form.target_role} onChange={e => setForm({ ...form, target_role: e.target.value })}>
                  <option value="">All</option>
                  <option value="student">Students</option>
                  <option value="teacher">Teachers</option>
                  <option value="parent">Parents</option>
                </select>
                <button type="submit" className="btn-accent-glass" style={{ width: '100%', marginTop: '0.5rem' }}><FiSend /> Send</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Notifications List */}
      <div className="glass-card" style={{ padding: '1.5rem' }}>
        {notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <FiBell style={{ fontSize: '3rem', marginBottom: '1rem' }} />
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map(n => (
            <div
              key={n.id}
              className={`notification-item ${!n.is_read_by_user ? 'unread' : ''}`}
              onClick={() => markRead(n.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ color: 'var(--primary-light)', fontSize: '1.2rem', marginTop: 2 }}>
                    {typeIcons[n.notification_type] || <FiBell />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.25rem' }}>{n.title}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>{n.message}</div>
                    <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem' }}>
                      <span className={`badge-glass ${priorityColors[n.priority]}`}>{n.priority}</span>
                      <span style={{ color: 'var(--text-muted)' }}>by {n.sender_name}</span>
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
