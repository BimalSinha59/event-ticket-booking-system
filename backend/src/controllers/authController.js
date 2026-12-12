const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/authMiddleware');

function createAuthController(db) {
  return {
    async register(req, res) {
      try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
          return res.status(400).json({ error: 'Name, email, and password are required.' });
        }

        if (password.length < 6) {
          return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const userRole = role === 'admin' ? 'admin' : 'user';

        const existing = await db.get('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
        if (existing) {
          return res.status(409).json({ error: 'A user with this email already exists.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await db.run(
          'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
          [name.trim(), normalizedEmail, hashedPassword, userRole]
        );

        const user = { id: result.id, name: name.trim(), email: normalizedEmail, role: userRole };
        const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });

        return res.status(201).json({ user, token });
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error during registration.' });
      }
    },

    async login(req, res) {
      try {
        const { email, password } = req.body;

        if (!email || !password) {
          return res.status(400).json({ error: 'Email and password are required.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const userRecord = await db.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);

        if (!userRecord) {
          return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, userRecord.password);
        if (!isMatch) {
          return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const user = {
          id: userRecord.id,
          name: userRecord.name,
          email: userRecord.email,
          role: userRecord.role
        };

        const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
        return res.status(200).json({ user, token });
      } catch (err) {
        return res.status(500).json({ error: 'Internal server error during login.' });
      }
    }
  };
}

module.exports = createAuthController;
