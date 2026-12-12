const { Pool } = require('pg');

function toPgParams(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

class Database {
  constructor(connectionString) {
    this.connectionString = connectionString || process.env.DATABASE_URL;
    this.pool = null;
  }

  async connect() {
    this.pool = new Pool({
      connectionString: this.connectionString,
      ssl: { rejectUnauthorized: false }
    });
    await this.pool.query('SELECT 1');
    return this.pool;
  }

  async run(sql, params = []) {
    let pgSql = toPgParams(sql);
    const isInsert = /^\s*INSERT\s+/i.test(pgSql);
    if (isInsert && !/RETURNING\s+/i.test(pgSql)) {
      pgSql += ' RETURNING id';
    }
    const res = await this.pool.query(pgSql, params);
    return {
      id: isInsert && res.rows[0] ? res.rows[0].id : null,
      changes: res.rowCount
    };
  }

  async get(sql, params = []) {
    const res = await this.pool.query(toPgParams(sql), params);
    return res.rows[0];
  }

  async all(sql, params = []) {
    const res = await this.pool.query(toPgParams(sql), params);
    return res.rows;
  }

  async initSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        event_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        venue TEXT NOT NULL,
        category TEXT NOT NULL,
        date_time TIMESTAMPTZ NOT NULL,
        ticket_price DOUBLE PRECISION NOT NULL CHECK(ticket_price >= 0),
        seats_available INTEGER NOT NULL CHECK(seats_available >= 0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        tickets INTEGER NOT NULL CHECK(tickets >= 1),
        total_price DOUBLE PRECISION NOT NULL CHECK(total_price >= 0),
        booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled'))
      )
    `);
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

module.exports = Database;