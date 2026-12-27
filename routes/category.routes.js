const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const { upload, uploadToCloudinary } = require('../middleware/upload');
const slugify = require('slugify');

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM categories WHERE is_active = true ORDER BY sort_order ASC');
    res.json(rows);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:slug', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM categories WHERE slug = $1 AND is_active = true', [req.params.slug]);
    if (!rows.length) return res.status(404).json({ message: 'Category not found' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { name, description, sort_order, meta_title, meta_description } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const image = req.file ? await uploadToCloudinary(req.file.buffer, 'madhavdevinecreation/categories') : null;
    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description, image, sort_order, meta_title, meta_description)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name, slug, description, image, sort_order || 0,
       meta_title || `${name} | MadhavDevineCreation`,
       meta_description || `Shop ${name} at MadhavDevineCreation`]
    );
    res.status(201).json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const existing = await pool.query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Not found' });
    const ex = existing.rows[0];
    const { name, description, sort_order, meta_title, meta_description } = req.body;
    const slug = name ? slugify(name, { lower: true, strict: true }) : ex.slug;
    const image = req.file ? await uploadToCloudinary(req.file.buffer, 'madhavdevinecreation/categories') : ex.image;
    const { rows } = await pool.query(
      `UPDATE categories SET name=$1, slug=$2, description=$3, image=$4, sort_order=$5,
       meta_title=$6, meta_description=$7, updated_at=NOW() WHERE id=$8 RETURNING *`,
      [name || ex.name, slug, description, image, sort_order || ex.sort_order,
       meta_title || ex.meta_title, meta_description || ex.meta_description, req.params.id]
    );
    res.json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('UPDATE categories SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Category deactivated' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
