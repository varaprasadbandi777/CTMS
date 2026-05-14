import { useEffect, useState } from 'react';
import api from '../services/api';
import { FiBookOpen, FiSearch } from 'react-icons/fi';

export default function TeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/teachers/').then(res => {
      setTeachers(res.data.results || res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const filtered = teachers.filter(t =>
    t.user?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.employee_id?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiBookOpen style={{ marginRight: 8 }} /> Teachers</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{teachers.length} faculty members</p>
        </div>
        <div style={{ position: 'relative' }}>
          <FiSearch style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="form-control-glass" placeholder="Search teachers..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.2rem', width: 250 }} />
        </div>
      </div>

      <div className="row g-3">
        {filtered.map(t => (
          <div key={t.id} className="col-md-6 col-lg-4 animate-in">
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: '1rem' }}>
                <div className="user-avatar" style={{ width: 48, height: 48, fontSize: '1.1rem' }}>
                  {t.user?.first_name?.[0]}{t.user?.last_name?.[0]}
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{t.user?.full_name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.designation}</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem' }}>
                <div><span style={{ color: 'var(--text-muted)' }}>ID:</span> {t.employee_id}</div>
                <div><span style={{ color: 'var(--text-muted)' }}>Dept:</span> {t.department_name}</div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Subjects: </span>
                  {t.subjects_list?.map(s => (
                    <span key={s.id} className="badge-glass badge-present" style={{ marginRight: 4, marginBottom: 4 }}>{s.code}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
