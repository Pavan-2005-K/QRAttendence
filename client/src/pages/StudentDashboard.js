import React, { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';
import '../App.css';

const API_URL = process.env.REACT_APP_API_URL || '';

// ── helpers ───────────────────────────────────────────────────
const pctClass = (p) => {
  const n = parseFloat(p);
  if (n >= 75) return 'pct-green';
  if (n >= 50) return 'pct-yellow';
  return 'pct-red';
};

// ── Profile Modal ─────────────────────────────────────────────
const ProfileModal = ({ user, onClose }) => {
  const subjects = (user.registrations || []).map(r => r.subject);
  return (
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
        <div className="profile-row" style={{ flexDirection: 'column', gap: '6px' }}>
          <span>Registered Subjects</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
            {subjects.length ? subjects.map((s) => (
              <span key={s} style={{
                background: 'var(--info-soft)', color: 'var(--info)',
                padding: '3px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600
              }}>{s}</span>
            )) : <span style={{ color: 'var(--muted)' }}>None</span>}
          </div>
        </div>
        <button className="btn btn-outline" style={{ marginTop: '1.5rem' }} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

// ── Attendance Table Modal ────────────────────────────────────
const AttendanceModal = ({ stats, onClose }) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="modal-box" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
      <h2>📊 My Attendance</h2>
      {!stats?.breakdown?.length ? (
        <p style={{ color: 'var(--muted)' }}>No subject data found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Attended</th>
                <th>Total Classes</th>
                <th>%</th>
              </tr>
            </thead>
            <tbody>
              {stats.breakdown.map((row, i) => (
                <tr key={i}>
                  <td><strong style={{ fontSize: '0.85rem' }}>{row.subject}</strong></td>
                  <td>{row.attended}</td>
                  <td>{row.totalClasses}</td>
                  <td>
                    <span className={`pct-pill ${pctClass(row.percentage)}`}>
                      {row.percentage}%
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

// ── Main Dashboard ────────────────────────────────────────────
const StudentDashboard = () => {
  const [scanResult, setScanResult]     = useState(null);
  const [stats, setStats]               = useState({ attended: 0, totalClasses: 0, percentage: 0, breakdown: [] });
  const [scannerMounted, setScannerMounted] = useState(false);
  const [showProfile, setShowProfile]   = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const scannerRef = useRef(null);

  const token = localStorage.getItem('token');
  const user  = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/attendance/my-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    setScannerMounted(true);
  }, []); // eslint-disable-line

  // Init scanner once
  useEffect(() => {
    if (!scannerMounted || scanResult) return;
    if (scannerRef.current) return;

    const scanner = new Html5QrcodeScanner(
      'reader',
      { fps: 10, qrbox: { width: 230, height: 230 }, rememberLastUsedCamera: true },
      false
    );

    scanner.render(
      (decodedText) => {
        scanner.clear().catch(() => {});
        scannerRef.current = null;
        setScanResult(decodedText);
        markAttendance(decodedText);
      },
      () => {}
    );

    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [scannerMounted, scanResult]); // eslint-disable-line

  const markAttendance = async (sessionId) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/attendance/mark`,
        { sessionId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('✅ ' + res.data.msg);
      fetchStats();
    } catch (err) {
      alert('❌ ' + (err.response?.data?.msg || 'Failed to mark attendance'));
      setScanResult(null);
    }
  };

  const pct    = parseFloat(stats.percentage) || 0;
  const pctCol = pct >= 75 ? 'var(--success)' : pct >= 50 ? '#f59e0b' : 'var(--accent)';

  return (
    <>
      <div className="dashboard">
        {/* Header */}
        <div className="dashboard-header">
          <div className="dashboard-header-row">
            <div>
              <span className="role-badge badge-student">Student</span>
              <h1>My Attendance</h1>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn btn-sm btn-outline" onClick={() => setShowAttendance(true)}>
                📊 Attendance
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
            <div className="stat-value">{stats.attended}</div>
            <div className="stat-label">Classes Attended</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{stats.totalClasses}</div>
            <div className="stat-label">Total Classes</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value" style={{ color: pctCol }}>{pct}%</div>
            <div className="stat-label">Overall Rate</div>
          </div>
        </div>

        {/* Scanner */}
        <div className="section-card">
          <h2>Scan QR Code</h2>
          {!scanResult ? (
            <div className="scanner-wrap">
              <div id="reader" style={{ width: '100%' }} />
            </div>
          ) : (
            <div className="success-box">
              <h3>✅ Attendance Marked!</h3>
              <p>Session: {scanResult}</p>
              <button
                className="btn btn-primary"
                onClick={() => setScanResult(null)}
                style={{ maxWidth: 200, margin: '0 auto' }}
              >
                Scan New QR
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showProfile    && <ProfileModal    user={user} onClose={() => setShowProfile(false)} />}
      {showAttendance && <AttendanceModal stats={stats} onClose={() => setShowAttendance(false)} />}
    </>
  );
};

export default StudentDashboard;