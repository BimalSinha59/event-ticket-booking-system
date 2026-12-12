const express = require('express');
const createAuthController = require('../controllers/authController');

function createAuthRoutes(db) {
  const router = express.Router();
  const controller = createAuthController(db);

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}

module.exports = createAuthRoutes;
