import { useEffect, useState } from 'react';
import api from '../services/api';
import { FiCalendar, FiPlus, FiSave } from 'react-icons/fi';
import { useAuth } from '../services/AuthContext';
import { toast } from 'react-toastify';

const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const dayLabels = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat' };

export default function TimetablePage() {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ classroom: '', subject: '', day: 'monday', start_time: '09:00', end_time: '10:00', room_number: '' });

  const canEdit = user?.role === 'admin' || user?.role === 'teacher';

  useEffect(() => {
    Promise.all([
      api.get('/classrooms/'),
      api.get('/subjects/'),
    ]).then(([clsRes, subRes]) => {
      setClassrooms(clsRes.data.results || clsRes.data);
      setSubjects(subRes.data.results || subRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedClassroom) {
      api.get('/timetable/', { params: { classroom: selectedClassroom } })
        .then(res => setSlots(res.data.results || res.data))
        .catch(() => {});
    }
  }, [selectedClassroom]);

  const timeSlots = [...new Set(slots.map(s => s.start_time))].sort();

  const getSlot = (day, time) => slots.find(s => s.day === day && s.start_time === time);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/timetable/', { ...form, classroom: selectedClassroom || form.classroom });
      toast.success('Slot added!');
      setShowForm(false);
      api.get('/timetable/', { params: { classroom: selectedClassroom } })
        .then(res => setSlots(res.data.results || res.data));
    } catch {
      toast.error('Failed to add slot');
    }
  };

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiCalendar style={{ marginRight: 8 }} /> Timetable</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>View and manage class schedules</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select className="form-control-glass" value={selectedClassroom} onChange={e => setSelectedClassroom(e.target.value)} style={{ width: 220 }}>
            <option value="">Select Classroom</option>
            {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {canEdit && selectedClassroom && (
            <button className="btn-primary-glass" onClick={() => setShowForm(!showForm)}>
              <FiPlus /> Add Slot
            </button>
          )}
        </div>
      </div>

      {/* Add Slot Form */}
      {showForm && (
        <div className="glass-card animate-in" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Add Timetable Slot</h6>
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label-glass">Subject</label>
                <select className="form-control-glass" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required>
                  <option value="">Select</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label-glass">Day</label>
                <select className="form-control-glass" value={form.day} onChange={e => setForm({ ...form, day: e.target.value })}>
                  {days.map(d => <option key={d} value={d}>{dayLabels[d]}</option>)}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label-glass">Start</label>
                <input type="time" className="form-control-glass" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div className="col-md-2">
                <label className="form-label-glass">End</label>
                <input type="time" className="form-control-glass" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} />
              </div>
              <div className="col-md-2">
                <label className="form-label-glass">Room</label>
                <input type="text" className="form-control-glass" value={form.room_number} onChange={e => setForm({ ...form, room_number: e.target.value })} placeholder="R101" />
              </div>
              <div className="col-md-1 d-flex align-items-end">
                <button type="submit" className="btn-accent-glass" style={{ width: '100%' }}><FiSave /></button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Timetable Grid */}
      {selectedClassroom ? (
        <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
          <table className="table-glass">
            <thead>
              <tr>
                <th>Time</th>
                {days.map(d => <th key={d}>{dayLabels[d]}</th>)}
              </tr>
            </thead>
            <tbody>
              {timeSlots.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No timetable data</td></tr>
              ) : timeSlots.map(time => (
                <tr key={time}>
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{time}</td>
                  {days.map(day => {
                    const slot = getSlot(day, time);
                    return (
                      <td key={day}>
                        {slot ? (
                          <div className="timetable-slot">
                            <div style={{ fontWeight: 600, color: 'var(--primary-light)', fontSize: '0.85rem' }}>{slot.subject_code}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{slot.teacher_name}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{slot.room_number}</div>
                          </div>
                        ) : (
                          <div className="timetable-slot" style={{ opacity: 0.3 }}>-</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <FiCalendar style={{ fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-muted)' }}>Select a classroom to view timetable</p>
        </div>
      )}
    </div>
  );
}
