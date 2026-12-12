const express = require('express');
const createBookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/authMiddleware');

function createBookingRoutes(db) {
  const router = express.Router();
  const controller = createBookingController(db);

  router.use(authenticate);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', controller.cancelBooking);

  return router;
}

module.exports = createBookingRoutes;
