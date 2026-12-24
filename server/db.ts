import mysql from 'mysql2/promise';
import type { Pool, PoolConnection } from 'mysql2/promise';
import { DEFAULT_CATEGORIES, DEFAULT_BOOKMARKS, DEFAULT_SETTINGS } from '../src/data/defaultData.ts';

export interface DbConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl?: mysql.SslOptions | undefined;
}

function resolveSsl(searchParams: URLSearchParams): mysql.SslOptions | undefined {
  const envSsl = (process.env.DB_SSL || '').trim().toLowerCase();
  if (envSsl === 'false' || envSsl === '0' || envSsl === 'off' || envSsl === 'disable' || envSsl === 'disabled') {
    return undefined;
  }

  let mode = (searchParams.get('ssl-mode') || searchParams.get('sslmode') || '').trim().toUpperCase();
  if (!mode && (envSsl === 'true' || envSsl === '1' || envSsl === 'on' || envSsl === 'required')) {
    mode = 'REQUIRED';
  }
  if (!mode || mode === 'DISABLED') return undefined;

  if (mode === 'VERIFY_CA' || mode === 'VERIFY_IDENTITY') {
    // 校验证书链 / 主机名（需要服务器证书由受信任 CA 签发）
    return { rejectUnauthorized: true, minVersion: 'TLSv1.2' };
  }

  // REQUIRED / PREFERRED：强制加密传输，但不校验证书（与 MySQL ssl-mode=REQUIRED 语义一致）
  return { rejectUnauthorized: false, minVersion: 'TLSv1.2' };
}

/**
 * 读取数据库连接配置：
 * 1) 优先使用 DATABASE_URL（mysql://user:pass@host:port/database?ssl-mode=REQUIRED）
 * 2) 否则使用 MYSQL_HOST / MYSQL_PORT / MYSQL_USER / MYSQL_PASSWORD / MYSQL_DATABASE
 */
export function getDbConfig(): DbConnectionConfig {
  const rawUrl = (process.env.DATABASE_URL || process.env.MYSQL_URL || '').trim();
  if (rawUrl) {
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      throw new Error('DATABASE_URL 格式不合法，应形如 mysql://user:password@host:3306/database');
    }
    if (url.protocol !== 'mysql:' && url.protocol !== 'mariadb:') {
      throw new Error(`DATABASE_URL 协议不支持: ${url.protocol}（仅支持 mysql://）`);
    }
    const database = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!url.hostname || !database) {
      throw new Error('DATABASE_URL 缺少主机名或数据库名');
    }
    return {
      host: url.hostname,
      port: url.port ? Number(url.port) : 3306,
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database,
      ssl: resolveSsl(url.searchParams),
    };
  }

  if (process.env.MYSQL_HOST) {
    return {
      host: process.env.MYSQL_HOST,
      port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'nexus_nav',
      ssl: resolveSsl(new URLSearchParams()),
    };
  }

  throw new Error('缺少数据库配置：请在 .env 中设置 DATABASE_URL（或 MYSQL_HOST 等变量）');
}

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    const cfg = getDbConfig();
    pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      ssl: cfg.ssl,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_POOL_SIZE) || 10,
      queueLimit: 0,
      charset: 'utf8mb4_unicode_ci',
      connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT_MS) || 15000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    });
  }
  return pool;
}

/** 执行 SQL：SELECT 返回行数组，写操作返回 ResultSetHeader */
export async function query<T = any>(sql: string, params: any[] = []): Promise<T> {
  const [result] = await getPool().query(sql, params);
  return result as T;
}

/** 事务封装：自动 begin / commit / rollback */
export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      /* ignore rollback failure */
    }
    throw err;
  } finally {
    conn.release();
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}

/* ------------------------------ 表结构 ------------------------------ */

const CREATE_TABLES: string[] = [
  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(128) NOT NULL,
    name VARCHAR(255) NOT NULL,
    icon_name VARCHAR(128) NOT NULL DEFAULT 'Folder',
    sort_order INT NOT NULL DEFAULT 0,
    is_private TINYINT(1) NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    PRIMARY KEY (id),
    KEY idx_categories_sort (sort_order)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bookmarks (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS settings (
    \`key\` VARCHAR(128) NOT NULL,
    \`value\` LONGTEXT NOT NULL,
    updated_at BIGINT NOT NULL,
    PRIMARY KEY (\`key\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS admin_auth (
    id VARCHAR(64) NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    hint VARCHAR(255) NOT NULL DEFAULT '',
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/* ------------------------------ 可复用的 UPSERT 语句 ------------------------------ */

export const UPSERT_CATEGORY_SQL = `
  INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
  VALUES (?, ?, ?, ?, ?, ?) AS new
  ON DUPLICATE KEY UPDATE
    name = new.name,
    icon_name = new.icon_name,
    sort_order = new.sort_order,
    is_private = new.is_private`;

export const UPSERT_CATEGORY_BULK_SQL = `
  INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
  VALUES ? AS new
  ON DUPLICATE KEY UPDATE
    name = new.name,
    icon_name = new.icon_name,
    sort_order = new.sort_order,
    is_private = new.is_private`;

export const UPSERT_BOOKMARK_SQL = `
  INSERT INTO bookmarks (id, title, url, description, category_id, icon, is_pinned, clicks, tags, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) AS new
  ON DUPLICATE KEY UPDATE
    title = new.title,
    url = new.url,
    description = new.description,
    category_id = new.category_id,
    icon = new.icon,
    is_pinned = new.is_pinned,
    clicks = new.clicks,
    tags = new.tags,
    created_at = new.created_at`;

export const UPSERT_BOOKMARK_BULK_SQL = `
  INSERT INTO bookmarks (id, title, url, description, category_id, icon, is_pinned, clicks, tags, created_at)
  VALUES ? AS new
  ON DUPLICATE KEY UPDATE
    title = new.title,
    url = new.url,
    description = new.description,
    category_id = new.category_id,
    icon = new.icon,
    is_pinned = new.is_pinned,
    clicks = new.clicks,
    tags = new.tags,
    created_at = new.created_at`;

export const UPSERT_SETTING_SQL = `
  INSERT INTO settings (\`key\`, \`value\`, updated_at)
  VALUES (?, ?, ?) AS new
  ON DUPLICATE KEY UPDATE
    \`value\` = new.\`value\`,
    updated_at = new.updated_at`;

/* ------------------------------ 初始化 / 种子数据 ------------------------------ */

export async function ensureTables(): Promise<void> {
  for (const ddl of CREATE_TABLES) {
    await query(ddl);
  }
}

/**
 * 首次启动（空库）时写入默认分类、书签与设置。
 * 通过 AUTO_SEED=false 可关闭。
 */
export async function seedDefaultsIfEmpty(): Promise<void> {
  const now = Date.now();

  await withTransaction(async (conn) => {
    const [catCountRows] = await conn.query('SELECT COUNT(*) AS count FROM categories');
    const catCount = Number((catCountRows as any[])[0]?.count || 0);
    if (catCount === 0 && DEFAULT_CATEGORIES.length > 0) {
      const rows = DEFAULT_CATEGORIES.map((c) => [
        c.id,
        c.name,
        c.iconName || 'Folder',
        Number(c.sortOrder) || 0,
        c.isPrivate ? 1 : 0,
        now,
      ]);
      await conn.query(UPSERT_CATEGORY_BULK_SQL, [rows]);
    }

    const [bmCountRows] = await conn.query('SELECT COUNT(*) AS count FROM bookmarks');
    const bmCount = Number((bmCountRows as any[])[0]?.count || 0);
    if (bmCount === 0 && DEFAULT_BOOKMARKS.length > 0) {
      const rows = DEFAULT_BOOKMARKS.map((b) => [
        b.id,
        b.title,
        b.url,
        b.description || '',
        b.categoryId,
        b.icon || '',
        b.isPinned ? 1 : 0,
        Number(b.clicks) || 0,
        JSON.stringify(b.tags || []),
        Number(b.createdAt) || now,
      ]);
      await conn.query(UPSERT_BOOKMARK_BULK_SQL, [rows]);
    }

    const [setCountRows] = await conn.query('SELECT COUNT(*) AS count FROM settings');
    const setCount = Number((setCountRows as any[])[0]?.count || 0);
    if (setCount === 0) {
      const entries = Object.entries(DEFAULT_SETTINGS).filter(([k]) => k !== 'adminPassword');
      for (const [key, value] of entries) {
        await conn.query(UPSERT_SETTING_SQL, [key, JSON.stringify(value), now]);
      }
    }
  });
}

/** 启动时调用：校验连接、建表、写入种子数据 */
export async function initDatabase(): Promise<void> {
  const cfg = getDbConfig();
  const poolInstance = getPool();
  const conn = await poolInstance.getConnection();
  try {
    await conn.query('SELECT 1');
  } finally {
    conn.release();
  }

  await ensureTables();

  if (process.env.AUTO_SEED !== 'false') {
    await seedDefaultsIfEmpty();
  }

  console.log(
    `[db] MySQL 已连接：${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}（TLS: ${cfg.ssl ? 'on' : 'off'}，连接池上限: ${Number(process.env.DB_POOL_SIZE) || 10}）`
  );
}
