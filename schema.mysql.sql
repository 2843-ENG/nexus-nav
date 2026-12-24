-- 轻阅导航 · Node.js 后端 MySQL 表结构（MySQL 8.0+ / MariaDB 10.6+）
-- 服务启动时会自动执行等价的 CREATE TABLE IF NOT EXISTS，也可以手动导入：
--   mysql -h <host> -P <port> -u <user> -p <database> < schema.mysql.sql
-- 注意：带 `AS new` 行别名的 UPSERT 语法需要 MySQL 8.0.19+；更老的版本请升级或改用 VALUES(col) 写法。

-- 1. 分类表
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  icon_name VARCHAR(128) NOT NULL DEFAULT 'Folder',
  sort_order INT NOT NULL DEFAULT 0,
  is_private TINYINT(1) NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_categories_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. 书签表
CREATE TABLE IF NOT EXISTS bookmarks (
  id VARCHAR(128) NOT NULL,
  title VARCHAR(512) NOT NULL,
  url VARCHAR(2048) NOT NULL,
  description TEXT NULL,
  category_id VARCHAR(128) NOT NULL,
  icon TEXT NULL,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  clicks INT NOT NULL DEFAULT 0,
  tags TEXT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_bookmarks_category (category_id),
  KEY idx_bookmarks_rank (is_pinned, clicks, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. 亚克力外观与用户设置表（key/value，value 为 JSON 字符串）
CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(128) NOT NULL,
  `value` LONGTEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. 管理员鉴权表（仅一行：id = 'admin'）
CREATE TABLE IF NOT EXISTS admin_auth (
  id VARCHAR(64) NOT NULL,
  password_hash VARCHAR(128) NOT NULL,
  hint VARCHAR(255) NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 表建好后启动 `npm run dev` / `npm start`，服务检测到空库时会自动写入默认分类、书签与设置。
