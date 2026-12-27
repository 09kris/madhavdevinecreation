const router = require('express').Router();
const pool = require('../db');

const BASE_URL = 'https://madhavdevinecreation.com';

router.get('/sitemap.xml', async (req, res) => {
  try {
    const [products, categories, subcategories] = await Promise.all([
      pool.query('SELECT slug, updated_at FROM products WHERE is_active = true'),
      pool.query('SELECT slug, updated_at FROM categories WHERE is_active = true'),
      pool.query('SELECT slug, updated_at FROM subcategories WHERE is_active = true')
    ]);

    const urls = [
      `<url><loc>${BASE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      `<url><loc>${BASE_URL}/shop</loc><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      ...categories.rows.map(c => `<url><loc>${BASE_URL}/category/${c.slug}</loc><lastmod>${new Date(c.updated_at).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`),
      ...subcategories.rows.map(s => `<url><loc>${BASE_URL}/subcategory/${s.slug}</loc><lastmod>${new Date(s.updated_at).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`),
      ...products.rows.map(p => `<url><loc>${BASE_URL}/product/${p.slug}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.6</priority></url>`)
    ];

    res.header('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/robots.txt', (req, res) => {
  res.header('Content-Type', 'text/plain');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\nSitemap: ${BASE_URL}/api/seo/sitemap.xml`);
});

module.exports = router;
