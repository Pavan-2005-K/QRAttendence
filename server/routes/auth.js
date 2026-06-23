const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const auth    = require('../middleware/auth'); // middleware only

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

// ── REGISTER ──────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, idNumber, subject } = req.body;

    if (!subject || !SUBJECTS.includes(subject)) {
      return res.status(400).json({ msg: 'Please select a valid subject' });
    }

    const existing = await User.findOne({ email, subject });
    if (existing) {
      return res.status(400).json({ msg: `Already registered for ${subject}` });
    }

    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({ name, email, password: hashedPassword, role, idNumber, subject });
    await user.save();

    res.status(201).json({ msg: 'Registered successfully!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── LOGIN ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'User does not exist' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid password' });

    // All subject registrations for this email
    const allRegistrations = await User.find({ email }).select('_id subject idNumber name role');

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id:            user._id,
        name:          user.name,
        email:         user.email,
        idNumber:      user.idNumber,
        role:          user.role,
        subject:       user.subject,
        registrations: allRegistrations
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET PROFILE ───────────────────────────────────────────────
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });

    const allRegistrations = await User.find({ email: user.email }).select('subject');
    res.json({
      ...user.toObject(),
      subjects: allRegistrations.map(r => r.subject)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET ALL STUDENTS (teacher only) ──────────────────────────
router.get('/all-students', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ msg: 'Access denied' });
    }
    const students = await User.find({ role: 'student' }).select('name email idNumber subject');
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;