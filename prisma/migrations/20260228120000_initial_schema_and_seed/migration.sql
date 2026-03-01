CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  admin_totp_enabled BOOLEAN NOT NULL DEFAULT false,
  admin_totp_secret_encrypted TEXT,
  admin_totp_temp_secret_encrypted TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  verification_token_hash VARCHAR(128),
  verification_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  ip VARCHAR(64),
  user_agent VARCHAR(512),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_id ON admin_audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action ON admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at);

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset_at
ON rate_limit_buckets(reset_at);

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(120) UNIQUE NOT NULL,
  description TEXT,
  tone VARCHAR(40),
  item_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS categories_set_updated_at ON categories;
CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS books (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category_id VARCHAR(64) REFERENCES categories(id) ON DELETE SET NULL,
  category_name VARCHAR(120),
  price DECIMAL(10, 2) NOT NULL,
  rating DECIMAL(3, 2) NOT NULL,
  badge VARCHAR(80),
  cover_tone TEXT NOT NULL,
  description TEXT,
  pdf_url TEXT,
  details JSONB,
  highlights TEXT[] NOT NULL DEFAULT '{}',
  chapters TEXT[] NOT NULL DEFAULT '{}',
  author_bio TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_books_category_id ON books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_category_name ON books(category_name);
CREATE INDEX IF NOT EXISTS idx_books_created_by_id ON books(created_by_id);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);

DROP TRIGGER IF EXISTS books_set_updated_at ON books;
CREATE TRIGGER books_set_updated_at
BEFORE UPDATE ON books
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(64) PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'paid',
  currency VARCHAR(8) NOT NULL DEFAULT 'MMK',
  total_amount DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

DROP TRIGGER IF EXISTS orders_set_updated_at ON orders;
CREATE TRIGGER orders_set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  book_id VARCHAR(64) NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  title_snapshot VARCHAR(255) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  line_total DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_order_items_order_book_unique
ON order_items(order_id, book_id);
CREATE INDEX IF NOT EXISTS idx_order_items_book_id ON order_items(book_id);

INSERT INTO categories (id, slug, name, description, tone, item_count)
VALUES
  ('cat-fiction', 'fiction', 'Fiction', 'Character-driven stories, award winners, and page-turners.', '#31795f', 320),
  ('cat-productivity', 'productivity', 'Productivity', 'Practical systems for focus, habits, and working better daily.', '#2f6784', 180),
  ('cat-design', 'design', 'Design', 'Interface thinking, visual systems, and modern product craft.', '#9a6627', 140),
  ('cat-lifestyle', 'lifestyle', 'Lifestyle', 'Food, wellness, travel, and mindful everyday living.', '#8a5841', 145),
  ('cat-romance', 'romance', 'Romance', 'Heartfelt stories, warm characters, and emotional journeys.', '#b15d72', 110),
  ('cat-technology', 'technology', 'Technology', 'Data, software, and future-focused thinking for modern teams.', '#4f5fb4', 205),
  ('cat-hobby', 'hobby', 'Hobby', 'Hands-on guides for practical hobbies and crafts.', '#4c7b3f', 90)
ON CONFLICT (id) DO UPDATE
SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  tone = EXCLUDED.tone,
  item_count = EXCLUDED.item_count;

INSERT INTO books (
  id,
  title,
  author,
  category_id,
  category_name,
  price,
  rating,
  badge,
  cover_tone,
  description,
  pdf_url,
  details,
  highlights,
  chapters,
  author_bio,
  is_published
)
VALUES
  (
    'bk-101',
    'The River Between Pines',
    'Evelyn Harper',
    'cat-fiction',
    'Fiction',
    19.99,
    4.80,
    'Editor Pick',
    'linear-gradient(135deg, #1f5e48 0%, #489a78 100%)',
    'A quiet-town mystery about family ties, second chances, and hidden letters.',
    'book-sample.pdf',
    '{"format":"PDF","pages":352,"language":"English","publisher":"Hearthside Press","publishDate":"Sep 12, 2024","isbn":"978-1-955874-21-9","fileSize":"6.4 MB"}'::jsonb,
    ARRAY[
      'Dual timeline mystery set in a riverside town.',
      'Character-driven storytelling with rich atmosphere.',
      'Includes book club discussion questions.'
    ],
    ARRAY[
      'Prologue: The Letter',
      'Chapter 1: Homecoming',
      'Chapter 2: The Pine Woods',
      'Chapter 3: The Old Boathouse',
      'Chapter 4: What Was Left Behind'
    ],
    'Evelyn Harper writes literary mysteries about family legacies and small towns. She is a former journalist and an avid hiker.',
    true
  ),
  (
    'bk-102',
    'Atomic Habits for Teams',
    'Noah Whitman',
    'cat-productivity',
    'Productivity',
    24.50,
    4.70,
    'Best Seller',
    'linear-gradient(135deg, #124f6d 0%, #2e8ca8 100%)',
    'A practical guide to building stronger team habits with simple weekly systems.',
    'book-sample.pdf',
    '{"format":"PDF","pages":288,"language":"English","publisher":"Northgate Business","publishDate":"Jan 8, 2025","isbn":"978-1-944312-90-4","fileSize":"5.1 MB"}'::jsonb,
    ARRAY[
      'Weekly playbooks for high-performing teams.',
      'Templates for retrospectives and habit check-ins.',
      'Real-world examples from product organizations.'
    ],
    ARRAY[
      'Chapter 1: The Habit Loop at Work',
      'Chapter 2: Team Identity',
      'Chapter 3: Rituals That Stick',
      'Chapter 4: Measurement and Momentum',
      'Chapter 5: The 90-Day Reset'
    ],
    'Noah Whitman is a leadership coach focused on team systems and organizational clarity. He advises growing tech teams on habit design.',
    true
  ),
  (
    'bk-103',
    'Designing Quiet Interfaces',
    'Mira Solis',
    'cat-design',
    'Design',
    29.00,
    4.90,
    'Top Rated',
    'linear-gradient(135deg, #7f4a18 0%, #d28a42 100%)',
    'Design principles for clear digital products that reduce noise and improve focus.',
    'book-sample.pdf',
    '{"format":"PDF","pages":240,"language":"English","publisher":"Studio Meridian","publishDate":"Nov 3, 2024","isbn":"978-1-927441-18-2","fileSize":"4.7 MB"}'::jsonb,
    ARRAY[
      'Frameworks for calm, focused UI design.',
      'Before-and-after redesigns from real products.',
      'Accessibility and readability checklists.'
    ],
    ARRAY[
      'Chapter 1: The Cost of Noise',
      'Chapter 2: Hierarchy That Breathes',
      'Chapter 3: Motion with Intent',
      'Chapter 4: Color as a Guide',
      'Chapter 5: Shipping Quiet Defaults'
    ],
    'Mira Solis leads product design teams and writes about clarity in digital experiences. Her work has shaped tools used by millions.',
    true
  ),
  (
    'bk-104',
    'Weekend Baking Journal',
    'Jonah Pierce',
    'cat-lifestyle',
    'Lifestyle',
    17.75,
    4.60,
    'Trending',
    'linear-gradient(135deg, #6c3f2b 0%, #b5754c 100%)',
    'A visual baking notebook with tested weekend recipes and planning templates.',
    'book-sample.pdf',
    '{"format":"PDF","pages":192,"language":"English","publisher":"Oak & Grain","publishDate":"Jun 15, 2024","isbn":"978-1-809214-33-7","fileSize":"7.2 MB"}'::jsonb,
    ARRAY[
      'Step-by-step weekend baking plans.',
      'Room for notes, swaps, and timing.',
      'Includes pantry checklists and schedules.'
    ],
    ARRAY[
      'Chapter 1: Saturday Morning Prep',
      'Chapter 2: Quick Loaves',
      'Chapter 3: Slow Ferments',
      'Chapter 4: Sweet Afternoon Bakes',
      'Chapter 5: Sunday Reset'
    ],
    'Jonah Pierce is a home baker and recipe developer known for approachable weekend projects. He teaches baking workshops across the US.',
    true
  ),
  (
    'bk-105',
    'Moonlight on Cedar Street',
    'Leah Mercer',
    'cat-romance',
    'Romance',
    18.50,
    4.50,
    'Just Added',
    'linear-gradient(135deg, #25544f 0%, #59a59f 100%)',
    'A feel-good romance set in a coastal neighborhood full of old memories.',
    'book-sample.pdf',
    '{"format":"PDF","pages":320,"language":"English","publisher":"Seabrook Stories","publishDate":"Feb 4, 2025","isbn":"978-1-667214-08-9","fileSize":"6.0 MB"}'::jsonb,
    ARRAY[
      'Coastal setting with nostalgic charm.',
      'Slow-burn romance with witty dialogue.',
      'Includes a bonus epilogue chapter.'
    ],
    ARRAY[
      'Prologue: The Lighthouse',
      'Chapter 1: Back to Cedar Street',
      'Chapter 2: The Coffee Shop',
      'Chapter 3: Old Photographs',
      'Chapter 4: The Summer Festival'
    ],
    'Leah Mercer writes cozy romances featuring tight-knit communities and heartfelt reunions. She lives by the coast with her rescue dog.',
    true
  ),
  (
    'bk-106',
    'The Data Story Playbook',
    'Andre Cole',
    'cat-technology',
    'Technology',
    31.20,
    4.80,
    'New Release',
    'linear-gradient(135deg, #364766 0%, #7586b1 100%)',
    'Step-by-step methods for turning complex numbers into clear stories.',
    'book-sample.pdf',
    '{"format":"PDF","pages":264,"language":"English","publisher":"Signal Ridge","publishDate":"Oct 21, 2024","isbn":"978-1-552091-72-6","fileSize":"5.8 MB"}'::jsonb,
    ARRAY[
      'Story frameworks for stakeholders and teams.',
      'Templates for slides, memos, and dashboards.',
      'Practical examples across business domains.'
    ],
    ARRAY[
      'Chapter 1: The 3-Beat Data Story',
      'Chapter 2: Audience-First Framing',
      'Chapter 3: Visuals That Explain',
      'Chapter 4: Narrative Metrics',
      'Chapter 5: Executive Summaries'
    ],
    'Andre Cole helps teams communicate analytics through clear narratives. He has led data storytelling workshops for global companies.',
    true
  ),
  (
    'bk-107',
    'Gardens Through Four Seasons',
    'Priya Anand',
    'cat-hobby',
    'Hobby',
    22.40,
    4.70,
    'Staff Favorite',
    'linear-gradient(135deg, #345037 0%, #77a45a 100%)',
    'A practical seasonal gardening handbook with simple plans for beginners.',
    'book-sample.pdf',
    '{"format":"PDF","pages":224,"language":"English","publisher":"Verdant House","publishDate":"Mar 9, 2024","isbn":"978-1-449300-51-3","fileSize":"6.9 MB"}'::jsonb,
    ARRAY[
      'Season-by-season planting guides.',
      'Simple layouts for small spaces.',
      'Troubleshooting tips for common issues.'
    ],
    ARRAY[
      'Chapter 1: Spring Planning',
      'Chapter 2: Summer Growth',
      'Chapter 3: Autumn Harvest',
      'Chapter 4: Winter Care',
      'Chapter 5: Soil and Tools'
    ],
    'Priya Anand is a horticulturist specializing in beginner-friendly gardens. She shares seasonal tips through workshops and community gardens.',
    true
  )
ON CONFLICT (id) DO UPDATE
SET
  title = EXCLUDED.title,
  author = EXCLUDED.author,
  category_id = EXCLUDED.category_id,
  category_name = EXCLUDED.category_name,
  price = EXCLUDED.price,
  rating = EXCLUDED.rating,
  badge = EXCLUDED.badge,
  cover_tone = EXCLUDED.cover_tone,
  description = EXCLUDED.description,
  pdf_url = EXCLUDED.pdf_url,
  details = EXCLUDED.details,
  highlights = EXCLUDED.highlights,
  chapters = EXCLUDED.chapters,
  author_bio = EXCLUDED.author_bio,
  is_published = EXCLUDED.is_published;
