const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true },   // NOT unique — same email can register multiple subjects
  password: { type: String, required: true },
  role:     { type: String, enum: ['student', 'teacher'], default: 'student' },
  idNumber: { type: String, required: true },
  subject:  { type: String, required: true }    // ONE subject per registration record
});

// Compound unique: same person cannot register the SAME subject twice
UserSchema.index({ email: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model('User', UserSchema);