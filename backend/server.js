require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const brandRoutes = require('./routes/brands');
const mentionRoutes = require('./routes/mentions');
const dashboardRoutes = require('./routes/dashboard');
const viewRoutes = require('./routes/views');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/brands', brandRoutes);
app.use('/api/mentions', mentionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/views', viewRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/brandpulse';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
