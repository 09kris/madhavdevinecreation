const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');

router.post('/', async (req, res) => {
  try {
    const { customer, items, totalAmount, paymentMethod, notes } = req.body;
    const orderNumber = 'MDC' + Date.now();
    const { rows } = await pool.query(
      `INSERT INTO orders (order_number, customer_name, customer_email, customer_phone,
        address_street, address_city, address_state, address_pincode,
        items, total_amount, payment_method, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [orderNumber, customer.name, customer.email, customer.phone,
       customer.address.street, customer.address.city, customer.address.state, customer.address.pincode,
       JSON.stringify(items), totalAmount, paymentMethod || 'cod', notes || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const conditions = [];
    const params = [];
    if (status) { conditions.push(`status = $1`); params.push(status); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await pool.query(`SELECT COUNT(*) FROM orders ${where}`, params);
    const total = parseInt(countRes.rows[0].count);
    params.push(limit, (page - 1) * limit);
    const i = params.length;
    const { rows } = await pool.query(
      `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT $${i - 1} OFFSET $${i}`, params
    );
    res.json({ orders: rows, total });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Order not found' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/:id/status', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [req.body.status, req.params.id]
    );
    res.json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

module.exports = router;
