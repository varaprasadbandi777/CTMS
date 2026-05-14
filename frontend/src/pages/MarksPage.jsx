import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { toast } from 'react-toastify';
import { FiEdit3, FiDownload, FiSave, FiFilter } from 'react-icons/fi';

export default function MarksPage() {
  const { user } = useAuth();
  const [marks, setMarks] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [entryMode, setEntryMode] = useState(false);
  const [maxMarks, setMaxMarks] = useState(40);
  const [markEntries, setMarkEntries] = useState({});

  const canEdit = user?.role === 'admin' || user?.role === 'teacher';
  const examTypes = [
    { value: 'internal_1', label: 'Internal 1' },
    { value: 'internal_2', label: 'Internal 2' },
    { value: 'internal_3', label: 'Internal 3' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'external', label: 'External' },
  ];

  useEffect(() => {
    api.get('/subjects/').then(res => {
      setSubjects(res.data.results || res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchMarks();
  }, [selectedSubject, selectedExam]);

  const fetchMarks = () => {
    let params = {};
    if (selectedSubject) params.subject = selectedSubject;
    if (selectedExam) params.exam_type = selectedExam;
    api.get('/marks/', { params }).then(res => {
      setMarks(res.data.results || res.data);
    }).catch(() => {});
  };

  const startEntry = () => {
    if (!selectedSubject || !selectedExam) {
      toast.warning('Please select subject and exam type');
      return;
    }
    api.get('/students/').then(res => {
      const studs = res.data.results || res.data;
      setStudents(studs);
      const initial = {};
      studs.forEach(s => { initial[s.id] = 0; });
      marks.forEach(m => {
        if (initial.hasOwnProperty(m.student)) {
          initial[m.student] = m.marks_obtained;
        }
      });
      setMarkEntries(initial);
      setEntryMode(true);
    }).catch(() => {});
  };

  const handleMarkChange = (studentId, value) => {
    setMarkEntries(prev => ({ ...prev, [studentId]: parseFloat(value) || 0 }));
  };

  const submitMarks = async () => {
    const data = {
      subject_id: parseInt(selectedSubject),
      exam_type: selectedExam,
      max_marks: maxMarks,
      records: Object.entries(markEntries).map(([sid, m]) => ({
        student_id: sid,
        marks_obtained: m,
      })),
    };
    try {
      await api.post('/marks/bulk_entry/', data);
      toast.success('Marks saved successfully!');
      setEntryMode(false);
      fetchMarks();
    } catch {
      toast.error('Failed to save marks');
    }
  };

  const getGrade = (pct) => {
    if (pct >= 90) return { grade: 'O', color: 'var(--success)' };
    if (pct >= 80) return { grade: 'A+', color: 'var(--accent)' };
    if (pct >= 70) return { grade: 'A', color: 'var(--info)' };
    if (pct >= 60) return { grade: 'B+', color: 'var(--primary-light)' };
    if (pct >= 50) return { grade: 'B', color: 'var(--warning)' };
    if (pct >= 40) return { grade: 'C', color: 'var(--danger)' };
    return { grade: 'F', color: '#e74c3c' };
  };

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiEdit3 style={{ marginRight: 8 }} /> Marks Management</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Enter and view student marks</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canEdit && !entryMode && (
            <button className="btn-primary-glass" onClick={startEntry}><FiEdit3 /> Enter Marks</button>
          )}
          <button className="btn-outline-glass" onClick={() => window.open('/api/export/marks/', '_blank')}>
            <FiDownload /> Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label-glass">Subject</label>
            <select className="form-control-glass" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label-glass">Exam Type</label>
            <select className="form-control-glass" value={selectedExam} onChange={e => setSelectedExam(e.target.value)}>
              <option value="">All Exams</option>
              {examTypes.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <button className="btn-outline-glass" onClick={fetchMarks} style={{ width: '100%' }}>
              <FiFilter /> Apply
            </button>
          </div>
        </div>
      </div>

      {/* Marks Entry Mode */}
      {entryMode && (
        <div className="glass-card animate-in" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <h6 style={{ fontWeight: 700, margin: 0 }}>Enter Marks</h6>
              <div>
                <label className="form-label-glass" style={{ marginBottom: 0, marginRight: 8 }}>Max Marks:</label>
                <input type="number" className="form-control-glass" value={maxMarks} onChange={e => setMaxMarks(e.target.value)} style={{ width: 80, display: 'inline-block' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn-accent-glass" onClick={submitMarks}><FiSave /> Save</button>
              <button className="btn-outline-glass" onClick={() => setEntryMode(false)}>Cancel</button>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table-glass">
              <thead>
                <tr><th>Roll No</th><th>Student</th><th>Marks</th><th>%</th></tr>
              </thead>
              <tbody>
                {students.map(s => {
                  const pct = maxMarks > 0 ? ((markEntries[s.id] || 0) / maxMarks * 100).toFixed(1) : 0;
                  const g = getGrade(pct);
                  return (
                    <tr key={s.id}>
                      <td>{s.roll_number}</td>
                      <td>{s.user?.full_name}</td>
                      <td>
                        <input
                          type="number" className="form-control-glass"
                          style={{ width: 100 }} min={0} max={maxMarks}
                          value={markEntries[s.id] || ''} onChange={e => handleMarkChange(s.id, e.target.value)}
                        />
                      </td>
                      <td><span style={{ color: g.color, fontWeight: 600 }}>{pct}% ({g.grade})</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Marks Table */}
      <div className="glass-card" style={{ padding: '1.5rem' }}>
        <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Marks Records ({marks.length})</h6>
        <div style={{ overflowX: 'auto' }}>
          <table className="table-glass">
            <thead>
              <tr><th>Roll No</th><th>Student</th><th>Subject</th><th>Exam</th><th>Marks</th><th>%</th><th>Grade</th></tr>
            </thead>
            <tbody>
              {marks.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No records found</td></tr>
              ) : marks.map((m, i) => {
                const g = getGrade(m.percentage);
                return (
                  <tr key={i}>
                    <td>{m.student_roll}</td>
                    <td>{m.student_name}</td>
                    <td><span style={{ color: 'var(--primary-light)' }}>{m.subject_code}</span></td>
                    <td style={{ textTransform: 'capitalize' }}>{m.exam_type.replace('_', ' ')}</td>
                    <td>{m.marks_obtained} / {m.max_marks}</td>
                    <td>{m.percentage}%</td>
                    <td><span style={{ color: g.color, fontWeight: 700 }}>{g.grade}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
