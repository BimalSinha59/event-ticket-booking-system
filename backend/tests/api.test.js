require('dotenv').config();
const request = require('supertest');
const Database = require('../src/config/database');
const createApp = require('../src/app');

let db;
let app;
let adminToken;
let userToken;
let otherUserToken;

const futureDate = (days = 10) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const pastDate = (days = 5) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  db = new Database(process.env.DATABASE_URL);
  await db.connect();
  await db.initSchema();
  await db.run('TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE');
  app = createApp(db);
});

afterAll(async () => {
  await db.close();
});

describe('Auth API', () => {
  test('POST /api/auth/register - registers an admin user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Admin Alice',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('admin');
    adminToken = res.body.token;
  });

  test('POST /api/auth/register - registers regular users', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Regular Bob',
      email: 'bob@test.com',
      password: 'password123'
    });
    expect(res1.status).toBe(201);
    expect(res1.body.user.role).toBe('user');
    userToken = res1.body.token;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Other Charlie',
      email: 'charlie@test.com',
      password: 'password123'
    });
    expect(res2.status).toBe(201);
    otherUserToken = res2.body.token;
  });

  test('POST /api/auth/register - rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate Bob',
      email: 'bob@test.com',
      password: 'password123'
    });
    expect(res.status).toBe(409);
  });

  test('POST /api/auth/login - logs in with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@test.com',
      password: 'password123'
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/login - rejects invalid password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@test.com',
      password: 'wrongpassword'
    });
    expect(res.status).toBe(401);
  });

  test('Protected routes reject unauthenticated requests', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });
});

describe('Events API & Admin Authorization', () => {
  let eventId;

  test('POST /api/events - regular user cannot create an event (403)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        event_code: 'EVT-001',
        name: 'Forbidden Event',
        venue: 'Hall A',
        category: 'concert',
        date_time: futureDate(5),
        ticket_price: 50,
        seats_available: 100
      });
    expect(res.status).toBe(403);
  });

  test('POST /api/events - admin creates an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'EVT-001',
        name: 'Rock Concert',
        venue: 'Grand Arena',
        category: 'concert',
        date_time: futureDate(10),
        ticket_price: 75,
        seats_available: 10
      });
    expect(res.status).toBe(201);
    expect(res.body.event_code).toBe('EVT-001');
    eventId = res.body.id;
  });

  test('POST /api/events - rejects duplicate event_code', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'EVT-001',
        name: 'Duplicate Code Event',
        venue: 'Hall B',
        category: 'sports',
        date_time: futureDate(12),
        ticket_price: 30,
        seats_available: 50
      });
    expect(res.status).toBe(409);
  });

  test('GET /api/events - returns only upcoming events', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'EVT-PAST',
        name: 'Old Event',
        venue: 'Old Hall',
        category: 'theatre',
        date_time: pastDate(2),
        ticket_price: 20,
        seats_available: 50
      });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.some((e) => e.event_code === 'EVT-001')).toBe(true);
    expect(res.body.some((e) => e.event_code === 'EVT-PAST')).toBe(false);
  });

  test('GET /api/events/search - filters by name, venue, category, price range', async () => {
    const res = await request(app)
      .get('/api/events/search?name=Rock&category=concert&minPrice=50&maxPrice=100')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].event_code).toBe('EVT-001');
  });

  test('PUT /api/events/:id - admin updates event & rejects duplicate code', async () => {
    const dupRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT-PAST' });
    expect(dupRes.status).toBe(409);

    const okRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Rock Concert Deluxe', ticket_price: 80 });
    expect(okRes.status).toBe(200);
    expect(okRes.body.name).toBe('Rock Concert Deluxe');
    expect(okRes.body.ticket_price).toBe(80);
  });

  test('POST /api/events/:id/add-seats - admin adds seats, regular user rejected', async () => {
    const forbidden = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 5 });
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(ok.status).toBe(200);
    expect(ok.body.seats_available).toBe(15);
  });
});

describe('Bookings API & Business Rules', () => {
  let upcomingEventId;
  let pastEventId;
  let bookingId;

  beforeAll(async () => {
    const res1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'BOOK-001',
        name: 'Tech Conference',
        venue: 'Expo Center',
        category: 'conference',
        date_time: futureDate(14),
        ticket_price: 100,
        seats_available: 5
      });
    upcomingEventId = res1.body.id;

    const res2 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'BOOK-PAST',
        name: 'Past Conference',
        venue: 'Old Center',
        category: 'conference',
        date_time: pastDate(3),
        ticket_price: 100,
        seats_available: 5
      });
    pastEventId = res2.body.id;
  });

  test('Rejects invalid ticket counts (0, -2, 1.5, > seats_available) without changing seats', async () => {
    for (const invalidTickets of [0, -2, 1.5, 6]) {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: invalidTickets });
      expect(res.status).toBe(400);
    }

    const ev = await db.get('SELECT seats_available FROM events WHERE id = ?', [upcomingEventId]);
    expect(ev.seats_available).toBe(5);
  });

  test('Rejects booking for a past event', async () => {
    const res = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
  });

  test('Successfully books tickets, decrements seats, and records total price', async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(3);
    expect(res.body.total_price).toBe(300);
    expect(res.body.status).toBe('confirmed');
    bookingId = res.body.id;

    const ev = await db.get('SELECT seats_available FROM events WHERE id = ?', [upcomingEventId]);
    expect(ev.seats_available).toBe(2);
  });

  test('GET /api/bookings/me - returns logged-in user bookings', async () => {
    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].id).toBe(bookingId);
  });

  test('POST /api/bookings/:id/cancel - rejects cancellation by another user (403)', async () => {
    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(res.status).toBe(403);
  });

  test('POST /api/bookings/:id/cancel - owner cancels booking, returns seats, rejects double cancel', async () => {
    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');

    const ev = await db.get('SELECT seats_available FROM events WHERE id = ?', [upcomingEventId]);
    expect(ev.seats_available).toBe(5);

    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(doubleCancel.status).toBe(400);
  });
});