import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { FiFileText, FiDownload, FiUser } from 'react-icons/fi';
import { Bar, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, RadialLinearScale,
  PointElement, LineElement, Filler, Tooltip, Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function ReportsPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'student') {
      api.get('/students/').then(res => {
        const studs = res.data.results || res.data;
        setStudents(studs);
        if (studs.length > 0) {
          setSelectedStudent(studs[0].id);
          fetchReport(studs[0].id);
        }
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      api.get('/students/').then(res => {
        setStudents(res.data.results || res.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, []);

  const fetchReport = (id) => {
    if (!id) return;
    setSelectedStudent(id);
    api.get(`/students/${id}/report/`).then(res => {
      setReport(res.data);
    }).catch(() => {});
  };

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#a0a0c0' } } },
    scales: {
      x: { ticks: { color: '#6c6c8a' }, grid: { color: 'rgba(108,92,231,0.08)' } },
      y: { ticks: { color: '#6c6c8a' }, grid: { color: 'rgba(108,92,231,0.08)' }, beginAtZero: true, max: 100 },
    },
  };

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  // Group marks by subject
  const subjectMarks = {};
  if (report?.marks) {
    report.marks.forEach(m => {
      if (!subjectMarks[m.subject_code]) subjectMarks[m.subject_code] = [];
      subjectMarks[m.subject_code].push(m);
    });
  }

  const barData = {
    labels: Object.keys(subjectMarks),
    datasets: [{
      label: 'Average %',
      data: Object.values(subjectMarks).map(marks => {
        const avg = marks.reduce((s, m) => s + m.percentage, 0) / marks.length;
        return avg.toFixed(1);
      }),
      backgroundColor: 'rgba(108,92,231,0.6)',
      borderRadius: 8,
      borderSkipped: false,
    }],
  };

  const radarData = {
    labels: Object.keys(subjectMarks),
    datasets: [{
      label: 'Performance',
      data: Object.values(subjectMarks).map(marks => {
        const avg = marks.reduce((s, m) => s + m.percentage, 0) / marks.length;
        return avg.toFixed(1);
      }),
      backgroundColor: 'rgba(108,92,231,0.2)',
      borderColor: '#6c5ce7',
      pointBackgroundColor: '#6c5ce7',
    }],
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><FiFileText style={{ marginRight: 8 }} /> Student Reports</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Comprehensive academic performance reports</p>
        </div>
        {user?.role !== 'student' && (
          <select className="form-control-glass" value={selectedStudent} onChange={e => fetchReport(e.target.value)} style={{ width: 280 }}>
            <option value="">Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.roll_number} - {s.user?.full_name}</option>)}
          </select>
        )}
      </div>

      {report ? (
        <div>
          {/* Student Info Card */}
          <div className="glass-card animate-in" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            <div className="row align-items-center">
              <div className="col-md-1">
                <div className="user-avatar" style={{ width: 56, height: 56, fontSize: '1.2rem' }}>
                  {report.student?.user?.first_name?.[0]}{report.student?.user?.last_name?.[0]}
                </div>
              </div>
              <div className="col-md-5">
                <h5 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{report.student?.user?.full_name}</h5>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Roll: {report.student?.roll_number} | {report.student?.department_name} | Sem {report.student?.semester}
                </div>
              </div>
              <div className="col-md-3 text-center">
                <div style={{ fontSize: '2rem', fontWeight: 800, color: report.attendance_percentage >= 75 ? 'var(--success)' : 'var(--danger)' }}>
                  {report.attendance_percentage}%
                </div>
                <div className="stat-label">Attendance</div>
              </div>
              <div className="col-md-3 text-center">
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-light)' }}>
                  {report.gpa}
                </div>
                <div className="stat-label">GPA</div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="row g-3 mb-4">
            <div className="col-lg-7 animate-in">
              <div className="chart-container">
                <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Subject-wise Performance</h6>
                <div style={{ height: 280 }}>
                  <Bar data={barData} options={chartOpts} />
                </div>
              </div>
            </div>
            <div className="col-lg-5 animate-in">
              <div className="chart-container">
                <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Performance Radar</h6>
                <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Radar data={radarData} options={{ ...chartOpts, scales: { r: { ticks: { color: '#6c6c8a' }, grid: { color: 'rgba(108,92,231,0.15)' }, pointLabels: { color: '#a0a0c0' }, beginAtZero: true, max: 100 } } }} />
                </div>
              </div>
            </div>
          </div>

          {/* Marks Table */}
          <div className="glass-card animate-in" style={{ padding: '1.5rem' }}>
            <h6 style={{ fontWeight: 700, marginBottom: '1rem' }}>Detailed Marks</h6>
            <div style={{ overflowX: 'auto' }}>
              <table className="table-glass">
                <thead>
                  <tr><th>Subject</th><th>Exam</th><th>Marks</th><th>%</th></tr>
                </thead>
                <tbody>
                  {report.marks?.map((m, i) => (
                    <tr key={i}>
                      <td><span style={{ color: 'var(--primary-light)' }}>{m.subject_code}</span> {m.subject_name}</td>
                      <td style={{ textTransform: 'capitalize' }}>{m.exam_type.replace('_', ' ')}</td>
                      <td>{m.marks_obtained} / {m.max_marks}</td>
                      <td style={{ fontWeight: 600, color: m.percentage >= 60 ? 'var(--success)' : m.percentage >= 40 ? 'var(--warning)' : 'var(--danger)' }}>
                        {m.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <FiUser style={{ fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '1rem' }} />
          <p style={{ color: 'var(--text-muted)' }}>Select a student to view their report</p>
        </div>
      )}
    </div>
  );
}
