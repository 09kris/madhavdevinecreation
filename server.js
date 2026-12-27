require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));
app.use(express.json());

app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/subcategories', require('./routes/subcategory.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/seo', require('./routes/seo.routes'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', shop: 'MadhavDevineCreation' }));

// Initialize DB connection
const pool = require('./db');

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
