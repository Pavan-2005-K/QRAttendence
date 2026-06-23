const express    = require('express');
const router     = express.Router();
const Attendance = require('../models/Attendance');
const Session    = require('../models/Session');
const User       = require('../models/User');
const auth       = require('../middleware/auth');

// ── CREATE SESSION (Teacher generates QR) ─────────────────────
router.post('/create-session', auth, async (req, res) => {
  const { sessionId, subject } = req.body;
  if (!sessionId || !subject) {
    return res.status(400).json({ msg: 'sessionId and subject are required' });
  }
  try {
    const existing = await Session.findOne({ sessionId });
    if (existing) return res.status(400).json({ msg: 'Session already exists' });

    const session = new Session({ sessionId, subject, teacherId: req.user.id });
    await session.save();
    res.json({ msg: 'Session created', sessionId, subject });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── DELETE SESSION (Teacher removes QR before 60s) ────────────
router.delete('/delete-session/:sessionId', auth, async (req, res) => {
  try {
    const session = await Session.findOneAndDelete({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ msg: 'Session not found' });

    // Also remove any attendance already marked for this session
    await Attendance.deleteMany({ sessionId: req.params.sessionId });

    res.json({ msg: 'Session removed successfully' });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── MARK ATTENDANCE (Student scans QR) ───────────────────────
router.post('/mark', auth, async (req, res) => {
  const { sessionId } = req.body;
  try {
    const session = await Session.findOne({ sessionId });
    if (!session) return res.status(404).json({ msg: 'Invalid or expired QR code' });

    // Check student is registered for this subject
    const user = await User.findById(req.user.id);
    // Find registration for this subject (same email, matching subject)
    const registration = await User.findOne({ email: user.email, subject: session.subject });
    if (!registration) {
      return res.status(403).json({ msg: `You are not registered for ${session.subject}` });
    }

    const existingRecord = await Attendance.findOne({ student: req.user.id, sessionId });
    if (existingRecord) {
      return res.status(400).json({ msg: 'Attendance already marked for this session' });
    }

    const newAttendance = new Attendance({
      student:   req.user.id,
      sessionId,
      subject:   session.subject,
      status:    'Present'
    });
    await newAttendance.save();

    res.json({ msg: `Attendance marked for ${session.subject}`, attendance: newAttendance });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── MY STATS (Student - per subject breakdown) ────────────────
router.get('/my-stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    // All subjects this student (email) is registered for
    const registrations = await User.find({ email: user.email, role: 'student' });
    const subjects = registrations.map(r => r.subject);

    const breakdown = await Promise.all(subjects.map(async (subject) => {
      const totalClasses = await Session.countDocuments({ subject });
      const attended     = await Attendance.countDocuments({ student: req.user.id, subject });
      const percentage   = totalClasses > 0 ? ((attended / totalClasses) * 100).toFixed(1) : '0.0';
      return { subject, attended, totalClasses, percentage };
    }));

    // Overall totals
    const totalAttended = breakdown.reduce((s, b) => s + b.attended, 0);
    const totalClasses  = breakdown.reduce((s, b) => s + b.totalClasses, 0);
    const overallPct    = totalClasses > 0 ? ((totalAttended / totalClasses) * 100).toFixed(1) : '0.0';

    res.json({
      attended:     totalAttended,
      totalClasses,
      percentage:   overallPct,
      breakdown     // per-subject array for the table
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── TOTAL SESSIONS (Teacher dashboard count) ──────────────────
router.get('/total-sessions', auth, async (req, res) => {
  try {
    // Teacher sees sessions for their subject
    const teacher = await User.findById(req.user.id);
    const count   = await Session.countDocuments({ subject: teacher.subject });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── TOTAL STUDENTS (Teacher dashboard) ───────────────────────
router.get('/total-students', auth, async (req, res) => {
  try {
    const teacher = await User.findById(req.user.id);
    // Count unique students registered for this teacher's subject
    const count = await User.countDocuments({ role: 'student', subject: teacher.subject });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

// ── STUDENT ATTENDANCE TABLE (Teacher dashboard) ──────────────
router.get('/student-list', auth, async (req, res) => {
  try {
    const teacher  = await User.findById(req.user.id);
    const subject  = teacher.subject;

    // All students registered for this subject
    const students = await User.find({ role: 'student', subject }).select('name idNumber email');
    const total    = await Session.countDocuments({ subject });

    const rows = await Promise.all(students.map(async (s) => {
      const attended = await Attendance.countDocuments({ student: s._id, subject });
      return {
        name:       s.name,
        idNumber:   s.idNumber,
        email:      s.email,
        attended,
        total,
        percentage: total > 0 ? ((attended / total) * 100).toFixed(1) : '0.0'
      };
    }));

    res.json({ subject, rows });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;