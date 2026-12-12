function createBookingController(db) {
  return {
    async bookTickets(req, res) {
      try {
        const eventId = req.params.id;
        const userId = req.user.id;
        const { tickets } = req.body;

        // Business Rule: Whole number of at least 1
        if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
          return res.status(400).json({ error: 'Ticket count must be a whole number of at least 1.' });
        }

        const event = await db.get('SELECT * FROM events WHERE id = ?', [eventId]);
        if (!event) {
          return res.status(404).json({ error: 'Event not found.' });
        }

        // Business Rule: No past events
        if (new Date(event.date_time) <= new Date()) {
          return res.status(400).json({ error: 'Cannot book tickets for an event that has already passed.' });
        }

        // Business Rule: Must not exceed seats available
        if (tickets > event.seats_available) {
          return res.status(400).json({
            error: `Not enough seats available. Requested ${tickets}, but only ${event.seats_available} remaining.`
          });
        }

        const totalPrice = Number((event.ticket_price * tickets).toFixed(2));
        const bookedAt = new Date().toISOString();

        // Atomic seat decrement with guard
        const updateResult = await db.run(
          'UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?',
          [tickets, eventId, tickets]
        );

        if (updateResult.changes === 0) {
          return res.status(409).json({ error: 'Seats were just taken. Please try again.' });
        }

        const bookingResult = await db.run(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`,
          [userId, eventId, tickets, totalPrice, bookedAt]
        );

        const booking = await db.get('SELECT * FROM bookings WHERE id = ?', [bookingResult.id]);
        return res.status(201).json(booking);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while booking tickets.' });
      }
    },

    async getMyBookings(req, res) {
      try {
        const userId = req.user.id;
        const bookings = await db.all(
          `SELECT
            b.id,
            b.user_id,
            b.event_id,
            b.tickets,
            b.total_price,
            b.booked_at,
            b.status,
            e.event_code,
            e.name AS event_name,
            e.venue AS event_venue,
            e.category AS event_category,
            e.date_time AS event_date_time,
            e.ticket_price AS current_ticket_price
           FROM bookings b
           JOIN events e ON b.event_id = e.id
           WHERE b.user_id = ?
           ORDER BY b.booked_at DESC`,
          [userId]
        );
        return res.status(200).json(bookings);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while fetching bookings.' });
      }
    },

    async cancelBooking(req, res) {
      try {
        const bookingId = req.params.id;
        const userId = req.user.id;

        const booking = await db.get(
          `SELECT b.*, e.date_time AS event_date_time
           FROM bookings b
           JOIN events e ON b.event_id = e.id
           WHERE b.id = ?`,
          [bookingId]
        );

        if (!booking) {
          return res.status(404).json({ error: 'Booking not found.' });
        }

        // Business Rule: Only the user who made it can cancel it
        if (booking.user_id !== userId) {
          return res.status(403).json({ error: 'You are not authorized to cancel this booking.' });
        }

        // Business Rule: Cannot be cancelled twice
        if (booking.status === 'cancelled') {
          return res.status(400).json({ error: 'This booking has already been cancelled.' });
        }

        // Business Rule: Only before the event starts
        if (new Date(booking.event_date_time) <= new Date()) {
          return res.status(400).json({ error: 'Cannot cancel a booking after the event has started.' });
        }

        await db.run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", [bookingId]);
        await db.run(
          'UPDATE events SET seats_available = seats_available + ? WHERE id = ?',
          [booking.tickets, booking.event_id]
        );

        const updatedBooking = await db.get('SELECT * FROM bookings WHERE id = ?', [bookingId]);
        return res.status(200).json(updatedBooking);
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error while cancelling booking.' });
      }
    }
  };
}

module.exports = createBookingController;
