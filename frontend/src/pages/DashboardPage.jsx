import { useEffect, useState } from 'react';
import { useAuth } from '../services/AuthContext';
import api from '../services/api';
import { FiUsers, FiBookOpen, FiLayers, FiAlertTriangle, FiTrendingUp, FiCalendar } from 'react-icons/fi';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#a0a0c0', font: { family: 'Inter' } } },
  },
  scales: {
    x: { ticks: { color: '#6c6c8a' }, grid: { color: 'rgba(108,92,231,0.08)' } },
    y: { ticks: { color: '#6c6c8a' }, grid: { color: 'rgba(108,92,231,0.08)' } },
  },
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats/').then(res => {
      setStats(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner-glass" /></div>;

  const cards = [
    { label: 'Total Students', value: stats?.total_students || 0, icon: <FiUsers />, color: 'purple' },
    { label: 'Total Teachers', value: stats?.total_teachers || 0, icon: <FiBookOpen />, color: 'teal' },
    { label: 'Departments', value: stats?.total_departments || 0, icon: <FiLayers />, color: 'blue' },
    { label: 'Low Attendance', value: stats?.low_attendance_students || 0, icon: <FiAlertTriangle />, color: 'orange' },
  ];

  const barData = {
    labels: ['CSE', 'ECE', 'ME', 'CE'],
    datasets: [{
      label: 'Students per Dept',
      data: [10, 10, 0, 0],
      backgroundColor: ['rgba(108,92,231,0.7)', 'rgba(0,206,201,0.7)', 'rgba(116,185,255,0.7)', 'rgba(253,203,110,0.7)'],
      borderRadius: 8,
      borderSkipped: false,
    }],
  };

  const doughnutData = {
    labels: ['Present', 'Absent', 'Late'],
    datasets: [{
      data: [75, 15, 10],
      backgroundColor: ['rgba(0,184,148,0.8)', 'rgba(225,112,85,0.8)', 'rgba(253,203,110,0.8)'],
      borderWidth: 0,
    }],
  };

  const lineData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    datasets: [{
      label: 'Attendance %',
      data: [88, 82, 90, 85, 78, 92],
      borderColor: '#6c5ce7',
      backgroundColor: 'rgba(108,92,231,0.1)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#6c5ce7',
    }],
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>
          {user?.role === 'admin' ? 'Admin' : user?.role === 'teacher' ? 'Teacher' : user?.role === 'parent' ? 'Parent' : 'Student'} Dashboard
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Overview of your management system
        </p>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        {cards.map((card, i) => (
          <div key={i} className="col-sm-6 col-lg-3 animate-in">
            <div className={`stat-card ${card.color}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div className="stat-icon">{card.icon}</div>
                <FiTrendingUp style={{ color: 'var(--success)', fontSize: '0.9rem' }} />
              </div>
              <div className="stat-value">{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="row g-3 mb-4">
        <div className="col-lg-8 animate-in">
          <div className="chart-container">
            <h6 style={{ marginBottom: '1rem', fontWeight: 700 }}>
              <FiCalendar style={{ marginRight: 8 }} /> Weekly Attendance Trend
            </h6>
            <div style={{ height: 280 }}>
              <Line data={lineData} options={chartOptions} />
            </div>
          </div>
        </div>
        <div className="col-lg-4 animate-in">
          <div className="chart-container">
            <h6 style={{ marginBottom: '1rem', fontWeight: 700 }}>Attendance Distribution</h6>
            <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Doughnut data={doughnutData} options={{ ...chartOptions, scales: undefined }} />
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6 animate-in">
          <div className="chart-container">
            <h6 style={{ marginBottom: '1rem', fontWeight: 700 }}>Students per Department</h6>
            <div style={{ height: 260 }}>
              <Bar data={barData} options={chartOptions} />
            </div>
          </div>
        </div>
        <div className="col-lg-6 animate-in">
          <div className="chart-container">
            <h6 style={{ marginBottom: '1rem', fontWeight: 700 }}>Recent Activity</h6>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {[
                { text: 'Attendance marked for CSE Sem-3', time: '2 mins ago', type: 'attendance' },
                { text: 'Internal 1 marks uploaded', time: '15 mins ago', type: 'marks' },
                { text: 'New student registered', time: '1 hour ago', type: 'general' },
                { text: 'Low attendance alert sent', time: '2 hours ago', type: 'attendance' },
                { text: 'Timetable updated for ECE', time: '3 hours ago', type: 'timetable' },
              ].map((item, i) => (
                <div key={i} className="notification-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.9rem' }}>{item.text}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: 12 }}>{item.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
