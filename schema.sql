-- Cloudflare D1 Database Schema for Acrylic Navigation
-- Run this in Cloudflare dashboard (D1 > Console) or with Wrangler CLI:
-- npx wrangler d1 execute nav-db --file=./schema.sql

-- 1. Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon_name TEXT DEFAULT 'Folder',
  sort_order INTEGER DEFAULT 0,
  is_private INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- 2. Bookmarks Table
CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT DEFAULT '',
  category_id TEXT NOT NULL,
  icon TEXT DEFAULT '',
  is_pinned INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- 3. Acrylic & User Settings Table
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 4. Admin Auth & Password Table
CREATE TABLE IF NOT EXISTS admin_auth (
  id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  hint TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Seed initial categories if empty
INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES 
('fav', '常用推荐', 'Star', 1, 1700000000),
('dev', '开发编程', 'Code2', 2, 1700000001),
('ai', '人工智能', 'Sparkles', 3, 1700000002),
('design', '设计灵感', 'Palette', 4, 1700000003),
('office', '效率办公', 'Briefcase', 5, 1700000004),
('media', '摸鱼资讯', 'Coffee', 6, 1700000005);
