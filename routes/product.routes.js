const router = require('express').Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const slugify = require('slugify');

router.get('/', async (req, res) => {
  try {
    const { category, subcategory, featured, search, page = 1, limit = 12 } = req.query;
    const conditions = ['p.is_active = true'];
    const params = [];
    let i = 1;

    if (category) { conditions.push(`p.category_id = $${i++}`); params.push(category); }
    if (subcategory) { conditions.push(`p.subcategory_id = $${i++}`); params.push(subcategory); }
    if (featured === 'true') { conditions.push(`p.is_featured = true`); }
    if (search) { conditions.push(`(p.name ILIKE $${i} OR p.description ILIKE $${i++})`); params.push(`%${search}%`); }

    const where = conditions.join(' AND ');
    const offset = (page - 1) * limit;

    const countRes = await pool.query(
      `SELECT COUNT(*) FROM products p WHERE ${where}`, params
    );
    const total = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              s.name as subcategory_name, s.slug as subcategory_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN subcategories s ON p.subcategory_id = s.id
       WHERE ${where}
       ORDER BY p.is_featured DESC, p.created_at DESC
       LIMIT $${i++} OFFSET $${i++}`, params
    );

    const products = rows.map(r => formatProduct(r));
    res.json({ products, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:slug', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              s.name as subcategory_name, s.slug as subcategory_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN subcategories s ON p.subcategory_id = s.id
       WHERE p.slug = $1 AND p.is_active = true`, [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ message: 'Product not found' });
    res.json(formatProduct(rows[0]));
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, upload.array('images', 5), async (req, res) => {
  try {
    const { name, description, short_description, price, discount_price, category, subcategory,
            stock, sku, tags, is_featured, meta_title, meta_description, meta_keywords } = req.body;
    const slug = slugify(name, { lower: true, strict: true });
    const images = req.files?.length ? req.files.map(f => f.path) : [];
    const tagsArr = tags ? tags.split(',').map(t => t.trim()) : [];
    const { rows } = await pool.query(
      `INSERT INTO products (name, slug, description, short_description, price, discount_price,
        images, category_id, subcategory_id, stock, sku, tags, is_featured,
        meta_title, meta_description, meta_keywords)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [name, slug, description, short_description, price, discount_price || null,
       images, category, subcategory || null, stock || 0, sku || null, tagsArr,
       is_featured === 'true',
       meta_title || `Buy ${name} Online | MadhavDevineCreation`,
       meta_description || short_description || description.substring(0, 160),
       meta_keywords || tagsArr.join(', ')]
    );
    res.status(201).json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.put('/:id', auth, upload.array('images', 5), async (req, res) => {
  try {
    const ex = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (!ex.rows.length) return res.status(404).json({ message: 'Not found' });
    const p = ex.rows[0];
    const { name, description, short_description, price, discount_price, category, subcategory,
            stock, sku, tags, is_featured, meta_title, meta_description, meta_keywords } = req.body;
    const slug = name ? slugify(name, { lower: true, strict: true }) : p.slug;
    const images = req.files?.length ? req.files.map(f => f.path) : p.images;
    const tagsArr = tags ? tags.split(',').map(t => t.trim()) : p.tags;
    const { rows } = await pool.query(
      `UPDATE products SET name=$1, slug=$2, description=$3, short_description=$4, price=$5,
       discount_price=$6, images=$7, category_id=$8, subcategory_id=$9, stock=$10, sku=$11,
       tags=$12, is_featured=$13, meta_title=$14, meta_description=$15, meta_keywords=$16,
       updated_at=NOW() WHERE id=$17 RETURNING *`,
      [name || p.name, slug, description || p.description, short_description,
       price || p.price, discount_price || null, images, category || p.category_id,
       subcategory || null, stock ?? p.stock, sku || p.sku, tagsArr,
       is_featured !== undefined ? is_featured === 'true' : p.is_featured,
       meta_title || p.meta_title, meta_description || p.meta_description,
       meta_keywords || p.meta_keywords, req.params.id]
    );
    res.json(rows[0]);
  } catch (e) { res.status(400).json({ message: e.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('UPDATE products SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Product deactivated' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

function formatProduct(r) {
  return {
    _id: r.id, id: r.id,
    name: r.name, slug: r.slug, description: r.description,
    shortDescription: r.short_description,
    price: parseFloat(r.price),
    discountPrice: r.discount_price ? parseFloat(r.discount_price) : null,
    images: r.images || [],
    stock: r.stock, sku: r.sku, tags: r.tags || [],
    isFeatured: r.is_featured,
    metaTitle: r.meta_title, metaDescription: r.meta_description, metaKeywords: r.meta_keywords,
    category: r.category_id ? { _id: r.category_id, id: r.category_id, name: r.category_name, slug: r.category_slug } : null,
    subcategory: r.subcategory_id ? { _id: r.subcategory_id, id: r.subcategory_id, name: r.subcategory_name, slug: r.subcategory_slug } : null,
    ratings: { average: 0, count: 0 },
    createdAt: r.created_at
  };
}

module.exports = router;
