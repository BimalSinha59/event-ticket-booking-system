const express = require('express');
const cors = require('cors');
const createAuthRoutes = require('./routes/authRoutes');
const createEventRoutes = require('./routes/eventRoutes');
const createBookingRoutes = require('./routes/bookingRoutes');

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRoutes(db));
  app.use('/api/events', createEventRoutes(db));
  app.use('/api/bookings', createBookingRoutes(db));

  return app;
}

module.exports = createApp;
