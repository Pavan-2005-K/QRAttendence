const authRoutes = require('./routes/auth');

const express = require('express');

const mongoose = require('mongoose');

const cors = require('cors');

require('dotenv').config();



const app = express();



// Middleware

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'https://qr-attendence-nine.vercel.app'
];

const allowedOrigins = process.env.CLIENT_ALLOWED_ORIGINS
  ? process.env.CLIENT_ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : DEFAULT_ALLOWED_ORIGINS;

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

app.use(express.json()); // Allows the server to understand JSON data

app.use('/api/auth', authRoutes);

app.use('/api/attendance', require('./routes/attendance'));

// Connect to MongoDB

mongoose.connect(process.env.MONGO_URI)

  .then(() => console.log("✅ Connected to MongoDB"))

  .catch((err) => console.error("❌ MongoDB connection error:", err));



const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(`🚀 Server running on http://localhost:${PORT}`);

});