require('dotenv').config();
const pool = require('./db');

const schema = `
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  image VARCHAR(500),
  meta_title VARCHAR(255),
  meta_description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  description TEXT,
  image VARCHAR(500),
  meta_title VARCHAR(255),
  meta_description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT NOT NULL,
  short_description TEXT,
  price DECIMAL(10,2) NOT NULL,
  discount_price DECIMAL(10,2),
  images TEXT[] DEFAULT '{}',
  category_id UUID REFERENCES categories(id),
  subcategory_id UUID REFERENCES subcategories(id),
  stock INTEGER DEFAULT 0,
  sku VARCHAR(100) UNIQUE,
  tags TEXT[] DEFAULT '{}',
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  meta_title VARCHAR(255),
  meta_description TEXT,
  meta_keywords TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  address_street TEXT,
  address_city VARCHAR(100),
  address_state VARCHAR(100),
  address_pincode VARCHAR(20),
  items JSONB NOT NULL DEFAULT '[]',
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  payment_status VARCHAR(50) DEFAULT 'pending',
  payment_method VARCHAR(50) DEFAULT 'cod',
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
`;

async function initDB() {
  try {
    await pool.query(schema);
    console.log('Tables created successfully');

    // Create admin user
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('Admin@123', 10);
    await pool.query(`
      INSERT INTO users (name, email, password) VALUES ($1, $2, $3)
      ON CONFLICT (email) DO NOTHING
    `, ['Admin', 'admin@madhavdevinecreation.com', hash]);
    console.log('Admin user ready: admin@madhavdevinecreation.com / Admin@123');

    // Seed categories
    const categories = [
      ['LadduGopal Poshak', 'laddugopal-poshak', 'Beautiful handcrafted dresses for LadduGopal / Bal Gopal', 1],
      ['Pooja Thali & Accessories', 'pooja-thali-accessories', 'Complete pooja thali sets and accessories', 2],
      ['Incense & Dhoop', 'incense-dhoop', 'Premium agarbatti, dhoop sticks and cones', 3],
      ['Idols & Murti', 'idols-murti', 'Beautiful idols of Hindu gods and goddesses', 4],
      ['Pooja Samagri', 'pooja-samagri', 'Complete pooja samagri kits and individual items', 5],
      ['Decorative Items', 'decorative-items', 'Decorative items for mandir and home', 6]
    ];

    for (const [name, slug, desc, order] of categories) {
      await pool.query(`
        INSERT INTO categories (name, slug, description, sort_order, meta_title, meta_description)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (slug) DO NOTHING
      `, [name, slug, desc, order,
        `${name} | MadhavDevineCreation`,
        `Shop ${name} at MadhavDevineCreation - Premium Pooja Items & LadduGopal Poshak`
      ]);
    }
    console.log('Categories seeded');

    // Seed subcategories
    const catRes = await pool.query('SELECT id, slug FROM categories');
    const catMap = {};
    catRes.rows.forEach(r => catMap[r.slug] = r.id);

    const subcategories = [
      ['Summer Poshak', 'summer-poshak', 'laddugopal-poshak'],
      ['Winter Poshak', 'winter-poshak', 'laddugopal-poshak'],
      ['Festival Special Poshak', 'festival-special-poshak', 'laddugopal-poshak'],
      ['Janmashtami Special', 'janmashtami-special', 'laddugopal-poshak'],
      ['Brass Pooja Thali', 'brass-pooja-thali', 'pooja-thali-accessories'],
      ['Silver Plated Thali', 'silver-plated-thali', 'pooja-thali-accessories'],
      ['Agarbatti', 'agarbatti', 'incense-dhoop'],
      ['Dhoop Cones', 'dhoop-cones', 'incense-dhoop'],
      ['Krishna Idols', 'krishna-idols', 'idols-murti'],
      ['Ganesh Idols', 'ganesh-idols', 'idols-murti']
    ];

    for (const [name, slug, catSlug] of subcategories) {
      const catId = catMap[catSlug];
      if (!catId) continue;
      await pool.query(`
        INSERT INTO subcategories (name, slug, category_id, meta_title, meta_description)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (slug) DO NOTHING
      `, [name, slug, catId,
        `${name} | MadhavDevineCreation`,
        `Buy ${name} online at MadhavDevineCreation - Authentic Hindu Pooja Items`
      ]);
    }
    console.log('Subcategories seeded');
    console.log('\nDatabase setup complete!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

initDB();
