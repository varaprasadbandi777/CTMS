import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { toast } from 'react-toastify';
import { FiCheckSquare, FiDownload, FiFilter, FiSave } from 'react-icons/fi';

export default function AttendancePage() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [markMode, setMarkMode] = useState(false);
  const [records, setRecords] = useState({});

  const canMark = user?.role === 'admin' || user?.role === 'teacher';

  useEffect(() => {
    Promise.all([
      api.get('/subjects/'),
      api.get('/classrooms/'),
    ]).then(([subRes, clsRes]) => {
      setSubjects(subRes.data.results || subRes.data);
      setClassrooms(clsRes.data.results || clsRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [selectedSubject, selectedDate, selectedClassroom]);

  const fetchAttendance = () => {
    let params = {};
    if (selectedSubject) params.subject = selectedSubject;
    if (selectedDate) params.date = selectedDate;
    if (selectedClassroom) params.classroom = selectedClassroom;
    api.get('/attendance/', { params }).then(res => {
      setAttendance(res.data.results || res.data);
    }).catch(() => {});
  };

  const fetchStudents = () => {
    let params = {};
    if (selectedClassroom) params.classroom = selectedClassroom;
    api.get('/students/', { params }).then(res => {
      const studs = res.data.results || res.data;
      setStudents(studs);
      const initial = {};
      studs.forEach(s => { initial[s.id] = 'present'; });
      // Prefill from existing attendance
      attendance.forEach(a => {
        if (initial.hasOwnProperty(a.student)) {
          initial[a.student] = a.status;
        }
      });
      setRecords(initial);
    }).catch(() => {});
  };

  const startMarking = () => {
    if (!selectedSubject || !selectedDate) {
      toast.warning('Please select subject and date');
      return;
    }
    fetchStudents();
    setMarkMode(true);
  };

  const handleStatusChange = (studentId, status) => {
    setRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const submitAttendance = async () => {
    const data = {
      subject_id: parseInt(selectedSubject),
      date: selectedDate,
      records: Object.entries(records).map(([sid, status]) => ({
        student_id: sid,
        status: status,
      })),
    };
    try {
      await api.post('/attendance/bulk_mark/', data);
      toast.success('Attendance saved successfully!');
      setMarkMode(false);
      fetchAttendance();
    } catch (err) {
      toast.error('Failed to save attendance');
    }
  };

  const exportAttendance = () => {
    window.open(`/api/export/attendance/?classroom=${selectedClassroom}`, '_blank');
  };

  const statusColors = {
    present: 'badge-present',
    absent: 'badge-absent',
    late: 'badge-late',
    excused: 'badge-excused',
  };

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiCheckSquare style={{ marginRight: 8 }} /> Attendance</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Manage and track attendance records</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {canMark && !markMode && (
            <button className="btn-primary-glass" onClick={startMarking}>
              <FiCheckSquare /> Mark Attendance
            </button>
          )}
          {canMark && (
            <button className="btn-outline-glass" onClick={exportAttendance}>
              <FiDownload /> Export
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label-glass">Classroom</label>
            <select className="form-control-glass" value={selectedClassroom} onChange={e => setSelectedClassroom(e.target.value)}>
              <option value="">All Classes</option>
              {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label-glass">Subject</label>
            <select className="form-control-glass" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label-glass">Date</label>
            <input type="date" className="form-control-glass" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <button className="btn-outline-glass" onClick={fetchAttendance} style={{ width: '100%' }}>
              <FiFilter /> Apply Filter
            </button>
          </div>
        </div>
      </div>

      {/* Mark Attendance Mode */}
      {markMode && (
        <div className="glass-card animate-in" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h6 style={{ fontWeight: 700, margin: 0 }}>Mark Attendance - {selectedDate}</h6>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn-accent-glass" onClick={submitAttendance}><FiSave /> Save</button>
              <button className="btn-outline-glass" onClick={() => setMarkMode(false)}>Cancel</button>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table-glass">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>{s.roll_number}</td>
                    <td>{s.user?.full_name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {['present', 'absent', 'late', 'excused'].map(st => (
                          <button
                            key={st}
                            className={`badge-glass ${statusColors[st]}`}
                            style={{
                              cursor: 'pointer', border: records[s.id] === st ? '2px solid var(--primary)' : '2px solid transparent',
                              padding: '0.3rem 0.75rem', borderRadius: 8, textTransform: 'capitalize',
                            }}
                            onClick={() => handleStatusChange(s.id, st)}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance Records */}
      <div className="glass-card" style={{ padding: '1.5rem' }}>
        <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Attendance Records ({attendance.length})</h6>
        <div style={{ overflowX: 'auto' }}>
          <table className="table-glass">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No records found</td></tr>
              ) : (
                attendance.map((a, i) => (
                  <tr key={i}>
                    <td>{a.student_roll}</td>
                    <td>{a.student_name}</td>
                    <td><span style={{ color: 'var(--primary-light)' }}>{a.subject_code}</span></td>
                    <td>{a.date}</td>
                    <td><span className={`badge-glass ${statusColors[a.status]}`}>{a.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
