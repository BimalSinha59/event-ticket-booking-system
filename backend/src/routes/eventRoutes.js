const express = require('express');
const createEventController = require('../controllers/eventController');
const createBookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');

function createEventRoutes(db) {
  const router = express.Router();
  const eventController = createEventController(db);
  const bookingController = createBookingController(db);

  // All event endpoints are protected
  router.use(authenticate);

  router.get('/search', eventController.searchEvents);
  router.get('/', eventController.getUpcomingEvents);
  router.post('/', requireAdmin, eventController.createEvent);
  router.put('/:id', requireAdmin, eventController.updateEvent);
  router.delete('/:id', requireAdmin, eventController.deleteEvent);

  // Booking & Seat management on events
  router.post('/:id/book', bookingController.bookTickets);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

  return router;
}

module.exports = createEventRoutes;
