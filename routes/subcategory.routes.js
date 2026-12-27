const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const slugify = require('slugify');

router.get('/', async (req, res) => {
  try {
    let query = `SELECT s.*, c.name as category_name, c.slug as category_slug
                 FROM subcategories s JOIN categories c ON s.category_id = c.id
                 WHERE s.is_active = true`;
    const params = [];
    if (req.query.category) { params.push(req.query.category); query += ` AND s.category_id = $1`; }
    query += ' ORDER BY s.sort_order ASC';
    const { rows } = await pool.query(query, params);
    res.json(rows.map(r => ({
      ...r,
      category: { _id: r.category_id, id: r.category_id, name: r.category_name, slug: r.category_slug }
    })));
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:slug', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, c.name as category_name, c.slug as category_slug
       FROM subcategories s JOIN categories c ON s.category_id = c.id
       WHERE s.slug = $1 AND s.is_active = true`, [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ message: 'Subcategory not found' });
    const r = rows[0];
    res.json({ ...r, category: { _id: r.category_id, id: r.category_id, name: r.category_name, slug: r.category_slug } });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { name, category, description, meta_title, meta_description, sort_order } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const image = req.file ? req.file.path : null;
    const { rows } = await pool.query(
      `INSERT INTO subcategories (name, slug, category_id, description, image, sort_order, meta_title, meta_description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [name, slug, category, description, image, sort_order || 0,
       meta_title || `${name} | MadhavDevineCreation`,
       meta_description || `Buy ${name} at MadhavDevineCreation`]
    );
    res.status(201).json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const { name, category, description, meta_title, meta_description, sort_order } = req.body;
    const existing = await pool.query('SELECT * FROM subcategories WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Not found' });
    const ex = existing.rows[0];
    const slug = name ? slugify(name, { lower: true, strict: true }) : ex.slug;
    const image = req.file ? req.file.path : ex.image;
    const { rows } = await pool.query(
      `UPDATE subcategories SET name=$1, slug=$2, category_id=$3, description=$4, image=$5,
       sort_order=$6, meta_title=$7, meta_description=$8, updated_at=NOW() WHERE id=$9 RETURNING *`,
      [name || ex.name, slug, category || ex.category_id, description, image,
       sort_order || ex.sort_order, meta_title || ex.meta_title, meta_description || ex.meta_description, req.params.id]
    );
    res.json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('UPDATE subcategories SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Subcategory deactivated' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
