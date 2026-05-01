import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import axios from 'axios';
import '../App.css';

const QR_DURATION = 60;

// ── tiny helpers ──────────────────────────────────────────────
const pctClass = (p) => {
  const n = parseFloat(p);
  if (n >= 75) return 'pct-green';
  if (n >= 50) return 'pct-yellow';
  return 'pct-red';
};

// ── Profile Modal ─────────────────────────────────────────────
const ProfileModal = ({ user, onClose }) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
      <h2>👤 My Profile</h2>
      <div className="profile-row">
        <span>Name</span><span>{user.name}</span>
      </div>
      <div className="profile-row">
        <span>Email</span><span>{user.email}</span>
      </div>
      <div className="profile-row">
        <span>ID / USN</span><span>{user.idNumber}</span>
      </div>
      <div className="profile-row">
        <span>Role</span><span style={{ textTransform: 'capitalize' }}>{user.role}</span>
      </div>
      <div className="profile-row">
        <span>Subject</span><span>{user.subject}</span>
      </div>
      <button className="btn btn-outline" style={{ marginTop: '1.5rem' }} onClick={onClose}>
        Close
      </button>
    </div>
  </div>
);

// ── Attendance Table Modal ────────────────────────────────────
const AttendanceModal = ({ token, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://localhost:5000/api/attendance/student-list', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => { setData(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <h2>📋 Student Attendance — {data?.subject}</h2>
        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Loading…</p>
        ) : !data?.rows?.length ? (
          <p style={{ color: 'var(--muted)' }}>No students registered for this subject yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>USN / ID</th>
                  <th>Email</th>
                  <th>Attended</th>
                  <th>Total</th>
                  <th>%</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--muted)' }}>{i + 1}</td>
                    <td><strong>{r.name}</strong></td>
                    <td><code style={{ fontSize: '0.8rem' }}>{r.idNumber}</code></td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{r.email}</td>
                    <td>{r.attended}</td>
                    <td>{r.total}</td>
                    <td>
                      <span className={`pct-pill ${pctClass(r.percentage)}`}>
                        {r.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button className="btn btn-outline" style={{ marginTop: '1.5rem' }} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

// ── Main Dashboard ────────────────────────────────────────────
const TeacherDashboard = () => {
  const [qrValue, setQrValue]         = useState('');
  const [imageUrl, setImageUrl]       = useState('');
  const [timeLeft, setTimeLeft]       = useState(0);
  const [totalClasses, setTotalClasses] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [showProfile, setShowProfile]   = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);

  const token = localStorage.getItem('token');
  const user  = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchStats = async () => {
    try {
      const [sessRes, stuRes] = await Promise.all([
        axios.get('http://localhost:5000/api/attendance/total-sessions',
          { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:5000/api/attendance/total-students',
          { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setTotalClasses(sessRes.data.count);
      setTotalStudents(stuRes.data.count);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  useEffect(() => { fetchStats(); }, []); // eslint-disable-line

  // Countdown
  useEffect(() => {
    if (timeLeft <= 0) { setImageUrl(''); setQrValue(''); return; }
    const t = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft]);

  const generateQR = async () => {
    const sessionId = `session_${Date.now()}`;
    try {
      await axios.post(
        'http://localhost:5000/api/attendance/create-session',
        { sessionId, subject: user.subject },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const url = await QRCode.toDataURL(sessionId, { margin: 2, width: 240 });
      setQrValue(sessionId);
      setImageUrl(url);
      setTimeLeft(QR_DURATION);
      fetchStats();
    } catch (err) {
      console.error(err);
      alert('Could not create session. Is the server running?');
    }
  };

  const removeQR = async () => {
    if (!window.confirm('Remove this QR? Attendance already marked for it will also be deleted.')) return;
    try {
      await axios.delete(
        `http://localhost:5000/api/attendance/delete-session/${qrValue}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setImageUrl('');
      setQrValue('');
      setTimeLeft(0);
      fetchStats();
      alert('Session removed successfully.');
    } catch (err) {
      alert(err.response?.data?.msg || 'Failed to remove session');
    }
  };

  const pct = Math.round((timeLeft / QR_DURATION) * 100);

  return (
    <>
      <div className="dashboard">
        {/* Header */}
        <div className="dashboard-header">
          <div className="dashboard-header-row">
            <div>
              <span className="role-badge badge-teacher">Teacher</span>
              <h1>Teacher Dashboard</h1>
              <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginTop: '2px' }}>
                {user.subject}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn btn-sm btn-outline" onClick={() => setShowAttendance(true)}>
                📋 Attendance
              </button>
              <button className="btn btn-sm btn-primary" onClick={() => setShowProfile(true)}>
                👤 Profile
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-tile highlight">
            <div className="stat-value">{totalClasses}</div>
            <div className="stat-label">Classes Conducted</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{totalStudents}</div>
            <div className="stat-label">Registered Students</div>
          </div>
        </div>

        {/* Generate Button */}
        <button
          className={`btn ${timeLeft > 0 ? 'btn-outline' : 'btn-accent'}`}
          onClick={generateQR}
          disabled={timeLeft > 0}
          style={{ marginBottom: '1.25rem' }}
        >
          {timeLeft > 0 ? `QR Active — ${timeLeft}s remaining` : 'Generate Attendance QR'}
        </button>

        {/* QR Display */}
        {imageUrl ? (
          <div className="section-card">
            <div className="card-header-row">
              <h2>Active Session</h2>
              <button className="btn btn-sm btn-danger" onClick={removeQR}>
                🗑 Remove QR
              </button>
            </div>
            <div className="qr-wrap">
              <img src={imageUrl} alt="Attendance QR Code" />
              <p className="qr-label"><span>●</span> Scan to mark attendance</p>
              <div className="timer-track" style={{ width: '100%' }}>
                <div className="timer-fill" style={{ width: `${pct}%` }} />
              </div>
              <p className="timer-text">Time remaining: <strong>{timeLeft}s</strong></p>
              <p className="session-id">{qrValue}</p>
            </div>
          </div>
        ) : (
          <div className="section-card" style={{ textAlign: 'center', color: 'var(--muted)', padding: '2.5rem 1.5rem' }}>
            <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📋</p>
            <p>No active session. Generate a QR to start taking attendance.</p>
          </div>
        )}
      </div>

      {/* Modals */}
      {showProfile    && <ProfileModal    user={user} onClose={() => setShowProfile(false)} />}
      {showAttendance && <AttendanceModal token={token} onClose={() => setShowAttendance(false)} />}
    </>
  );
};

export default TeacherDashboard;