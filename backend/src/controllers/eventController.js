function createEventController(db) {
  return {
    async createEvent(req, res) {
      try {
        const { event_code, name, venue, category, date_time, ticket_price, seats_available } = req.body;

        if (!event_code || !name || !venue || !category || !date_time || ticket_price === undefined || seats_available === undefined) {
          return res.status(400).json({ error: 'All event fields (event_code, name, venue, category, date_time, ticket_price, seats_available) are required.' });
        }

        const parsedDate = new Date(date_time);
        if (isNaN(parsedDate.getTime())) {
          return res.status(400).json({ error: 'Invalid date_time format. Use ISO 8601 format.' });
        }

        if (typeof ticket_price !== 'number' || ticket_price < 0) {
          return res.status(400).json({ error: 'ticket_price must be a non-negative number.' });
        }

        if (!Number.isInteger(seats_available) || seats_available < 0) {
          return res.status(400).json({ error: 'seats_available must be a non-negative integer.' });
        }

        const code = event_code.trim();
        const existing = await db.get('SELECT id FROM events WHERE event_code = ?', [code]);
        if (existing) {
          return res.status(409).json({ error: `Event code '${code}' already exists.` });
        }

        const result = await db.run(
          `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [code, name.trim(), venue.trim(), category.trim(), parsedDate.toISOString(), ticket_price, seats_available]
        );

        const created = await db.get('SELECT * FROM events WHERE id = ?', [result.id]);
        return res.status(201).json(created);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while creating event.' });
      }
    },

    async getUpcomingEvents(req, res) {
      try {
        const nowIso = new Date().toISOString();
        const events = await db.all(
          'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC',
          [nowIso]
        );
        return res.status(200).json(events);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while fetching events.' });
      }
    },

    async searchEvents(req, res) {
      try {
        const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
        const conditions = [];
        const params = [];

        if (name) {
          conditions.push('LOWER(name) LIKE ?');
          params.push(`%${name.trim().toLowerCase()}%`);
        }

        if (venue) {
          conditions.push('LOWER(venue) LIKE ?');
          params.push(`%${venue.trim().toLowerCase()}%`);
        }

        if (category) {
          conditions.push('LOWER(category) = ?');
          params.push(category.trim().toLowerCase());
        }

        if (startDate) {
          const parsedStart = new Date(startDate);
          if (!isNaN(parsedStart.getTime())) {
            conditions.push('date_time >= ?');
            params.push(parsedStart.toISOString());
          }
        }

        if (endDate) {
          const parsedEnd = new Date(endDate);
          if (!isNaN(parsedEnd.getTime())) {
            conditions.push('date_time <= ?');
            params.push(parsedEnd.toISOString());
          }
        }

        if (minPrice !== undefined && minPrice !== '') {
          const min = Number(minPrice);
          if (!isNaN(min)) {
            conditions.push('ticket_price >= ?');
            params.push(min);
          }
        }

        if (maxPrice !== undefined && maxPrice !== '') {
          const max = Number(maxPrice);
          if (!isNaN(max)) {
            conditions.push('ticket_price <= ?');
            params.push(max);
          }
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const events = await db.all(
          `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`,
          params
        );

        return res.status(200).json(events);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while searching events.' });
      }
    },

    async updateEvent(req, res) {
      try {
        const { id } = req.params;
        const existingEvent = await db.get('SELECT * FROM events WHERE id = ?', [id]);
        if (!existingEvent) {
          return res.status(404).json({ error: 'Event not found.' });
        }

        const {
          event_code = existingEvent.event_code,
          name = existingEvent.name,
          venue = existingEvent.venue,
          category = existingEvent.category,
          date_time = existingEvent.date_time,
          ticket_price = existingEvent.ticket_price,
          seats_available = existingEvent.seats_available
        } = req.body;

        const code = event_code.trim();
        if (code !== existingEvent.event_code) {
          const duplicate = await db.get('SELECT id FROM events WHERE event_code = ? AND id != ?', [code, id]);
          if (duplicate) {
            return res.status(409).json({ error: `Event code '${code}' already exists.` });
          }
        }

        const parsedDate = new Date(date_time);
        if (isNaN(parsedDate.getTime())) {
          return res.status(400).json({ error: 'Invalid date_time format.' });
        }

        if (typeof ticket_price !== 'number' || ticket_price < 0) {
          return res.status(400).json({ error: 'ticket_price must be a non-negative number.' });
        }

        if (!Number.isInteger(seats_available) || seats_available < 0) {
          return res.status(400).json({ error: 'seats_available must be a non-negative integer.' });
        }

        await db.run(
          `UPDATE events
           SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?
           WHERE id = ?`,
          [code, name.trim(), venue.trim(), category.trim(), parsedDate.toISOString(), ticket_price, seats_available, id]
        );

        const updated = await db.get('SELECT * FROM events WHERE id = ?', [id]);
        return res.status(200).json(updated);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while updating event.' });
      }
    },

    async deleteEvent(req, res) {
      try {
        const { id } = req.params;
        const existingEvent = await db.get('SELECT id FROM events WHERE id = ?', [id]);
        if (!existingEvent) {
          return res.status(404).json({ error: 'Event not found.' });
        }

        await db.run('DELETE FROM events WHERE id = ?', [id]);
        return res.status(200).json({ message: 'Event deleted successfully.' });
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while deleting event.' });
      }
    },

    async addSeats(req, res) {
      try {
        const { id } = req.params;
        const { seats } = req.body;

        if (!Number.isInteger(seats) || seats < 1) {
          return res.status(400).json({ error: 'Seats to add must be a whole number of at least 1.' });
        }

        const existingEvent = await db.get('SELECT * FROM events WHERE id = ?', [id]);
        if (!existingEvent) {
          return res.status(404).json({ error: 'Event not found.' });
        }

        await db.run(
          'UPDATE events SET seats_available = seats_available + ? WHERE id = ?',
          [seats, id]
        );

        const updated = await db.get('SELECT * FROM events WHERE id = ?', [id]);
        return res.status(200).json(updated);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while adding seats.' });
      }
    }
  };
}

module.exports = createEventController;
