require('dotenv').config();
const bcrypt = require('bcryptjs');
const Database = require('./config/database');
const createApp = require('./app');

const PORT = process.env.PORT || 5000;

async function seedDefaultData(db) {
  const adminEmail = 'admin@eventhub.com';
  const existingAdmin = await db.get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!existingAdmin) {
    const hash = await bcrypt.hash('admin123', 10);
    await db.run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Admin User', adminEmail, hash, 'admin']
    );
  }

  const eventCount = await db.get('SELECT COUNT(*) as count FROM events');
  if (eventCount.count === 0) {
    const future = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    const sampleEvents = [
      ['CONF-2026-01', 'Global Tech Summit 2026', 'Bengaluru Convention Center', 'conference', future(10), 149.99, 120],
      ['CONC-2026-02', 'Indie Rock Night Live', 'Mumbai Arena', 'concert', future(15), 59.50, 80],
      ['SPRT-2026-03', 'Premier League Finals Watch Party', 'Delhi Sports Complex', 'sports', future(20), 25.00, 200],
      ['THTR-2026-04', 'Hamlet: Modern Adaptation', 'National Theatre Auditorium', 'theatre', future(25), 45.00, 50]
    ];
    for (const ev of sampleEvents) {
      await db.run(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ev
      );
    }
  }
}

async function start() {
  const db = new Database();
  await db.connect();
  await db.initSchema();
  await seedDefaultData(db);

  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
