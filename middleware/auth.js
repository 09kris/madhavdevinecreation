const jwt = require('jsonwebtoken');
const pool = require('../db');

module.exports = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [decoded.id]);
    if (!rows.length) return res.status(401).json({ message: 'Unauthorized' });
    req.user = rows[0];
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};
