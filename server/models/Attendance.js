const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
  student:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId:   { type: String, required: true, index: true },
  subject:     { type: String, required: true },
  status:      { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' },
  date:        { type: Date, default: Date.now }
});

// One student cannot mark attendance twice for the same session
AttendanceSchema.index({ student: 1, sessionId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', AttendanceSchema);