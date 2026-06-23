const authRoutes = require('./routes/auth');

const express = require('express');

const mongoose = require('mongoose');

const cors = require('cors');

require('dotenv').config();



const app = express();



// Middleware

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';
app.use(cors({ origin: CLIENT_ORIGIN }));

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