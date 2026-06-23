import '../App.css';
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

const API_URL = process.env.REACT_APP_API_URL || '';

const SUBJECTS = [
  'Software Engineering',
  'Design and Analysis of Algorithms',
  'Advanced Graph Theory',
  'Computer Communication and Networks',
  'Microprocessor and Embedded Systems',
  'Biology for Engineers',
  'UHV',
  'AEC'
];

const Register = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'student', idNumber: '', subject: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const set = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subject) { alert('Please select a subject'); return; }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/auth/register`, formData);
      alert(res.data.msg);
      navigate('/login');
    } catch (err) {
      alert(err.response?.data?.msg || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>Create account</h1>
      <p className="subtitle">Register for the QR attendance system</p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Full Name</label>
          <input type="text" placeholder="Your full name" onChange={set('name')} required />
        </div>
        <div className="field">
          <label>Email</label>
          <input type="email" placeholder="you@example.com" onChange={set('email')} required />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" placeholder="••••••••" onChange={set('password')} required />
        </div>
        <div className="field">
          <label>ID Number (USN)</label>
          <input type="text" placeholder="e.g. 4NI21CS001" onChange={set('idNumber')} required />
        </div>
        <div className="field">
          <label>Role</label>
          <select onChange={set('role')} value={formData.role}>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
          </select>
        </div>
        <div className="field">
          <label>Subject</label>
          <select onChange={set('subject')} value={formData.subject} required>
            <option value="">— Select a subject —</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating account…' : 'Register'}
        </button>
      </form>

      <p className="auth-footer">
        Same email, different subject?{' '}
        <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
          Register again with the same email &amp; a new subject.
        </span>
      </p>
      <p className="auth-footer" style={{ marginTop: '0.5rem' }}>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
};

export default Register;