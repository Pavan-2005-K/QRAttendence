const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  sessionId:  { type: String, required: true, unique: true },
  subject:    { type: String, required: true },   // which subject this QR belongs to
  teacherId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt:  { type: Date, default: Date.now }
});

module.exports = mongoose.model('Session', SessionSchema);