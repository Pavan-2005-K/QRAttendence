import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import './App.css';

import Register        from './pages/Register';
import Login           from './pages/Login';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';

function NavBar() {
  const navigate  = useNavigate();
  const token     = localStorage.getItem('token');
  const role      = localStorage.getItem('role');
  const user      = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <nav>
      <div className="nav-container">
        <span className="nav-brand">QR Attendance</span>
        <div className="nav-links">
          {!token ? (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          ) : (
            <>
              <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem' }}>
                {user.name}
              </span>
              <Link to={role === 'teacher' ? '/teacher-dashboard' : '/student-dashboard'}>
                Dashboard
              </Link>
              <button className="nav-btn" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <NavBar />
      <div className="page-wrapper">
        <Routes>
          <Route path="/" element={
            <div className="welcome-page">
              <h1>Smart Attendance,<br />Zero Hassle.</h1>
              <p>Teachers generate a QR — students scan it. Done in seconds.</p>
              <div className="welcome-actions">
                <Link to="/login">  <button className="btn btn-primary">Login</button></Link>
                <Link to="/register"><button className="btn btn-outline">Register</button></Link>
              </div>
            </div>
          } />
          <Route path="/register"          element={<Register />} />
          <Route path="/login"             element={<Login />} />
          <Route path="/teacher-dashboard" element={<TeacherDashboard />} />
          <Route path="/student-dashboard" element={<StudentDashboard />} />
          <Route path="*" element={
            <div className="welcome-page">
              <h1>404</h1>
              <p>Page not found.</p>
              <Link to="/"><button className="btn btn-primary" style={{ width: 'auto', padding: '12px 28px' }}>Go Home</button></Link>
            </div>
          } />
        </Routes>
      </div>
    </Router>
  );
}

export default App;