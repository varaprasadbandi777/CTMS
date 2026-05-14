import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { FiUsers, FiSearch, FiPlus, FiAlertTriangle } from 'react-icons/fi';

export default function StudentsPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/students/').then(res => {
      setStudents(res.data.results || res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const filtered = students.filter(s =>
    s.user?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.roll_number?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiUsers style={{ marginRight: 8 }} /> Students</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{students.length} total students</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <FiSearch style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input type="text" className="form-control-glass" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.2rem', width: 250 }} />
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ padding: '1.5rem' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="table-glass">
            <thead>
              <tr><th>Roll No</th><th>Name</th><th>Department</th><th>Semester</th><th>Class</th><th>Attendance</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No students found</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{s.roll_number}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="user-avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>
                        {s.user?.first_name?.[0]}{s.user?.last_name?.[0]}
                      </div>
                      {s.user?.full_name}
                    </div>
                  </td>
                  <td>{s.department_name}</td>
                  <td>Sem {s.semester}</td>
                  <td>{s.classroom_name}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 60, height: 6, borderRadius: 3, background: 'var(--border-color)', overflow: 'hidden' }}>
                        <div style={{
                          width: `${s.attendance_percentage}%`, height: '100%', borderRadius: 3,
                          background: s.attendance_percentage >= 75 ? 'var(--success)' : 'var(--danger)',
                        }} />
                      </div>
                      <span style={{
                        fontSize: '0.85rem', fontWeight: 600,
                        color: s.attendance_percentage >= 75 ? 'var(--success)' : 'var(--danger)',
                      }}>
                        {s.attendance_percentage}%
                      </span>
                      {s.attendance_percentage > 0 && s.attendance_percentage < 75 && (
                        <FiAlertTriangle style={{ color: 'var(--danger)', fontSize: '0.8rem' }} title="Low attendance" />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
