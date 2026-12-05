const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const storyRoutes = require('./routes/storyRoutes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded voice recordings
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/stories', storyRoutes);

const pool = require('./config/db');

app.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM survivors');
    res.json({
      connected: true,
      rows: result.rows,
    });
  } catch (err) {
    console.error('DB test error:', err);
    res.status(500).json({
      connected: false,
      error: err?.message || String(err) || 'Unknown error',
      details: err,
    });
  }
});

// Multer & general error handler
app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

module.exports = app;