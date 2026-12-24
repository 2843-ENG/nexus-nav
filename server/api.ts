import express from 'express';
import crypto from 'crypto';
import {
  query,
  withTransaction,
  UPSERT_CATEGORY_SQL,
  UPSERT_CATEGORY_BULK_SQL,
  UPSERT_BOOKMARK_SQL,
  UPSERT_BOOKMARK_BULK_SQL,
  UPSERT_SETTING_SQL,
} from './db.ts';
import {
  hashPassword,
  safeEqual,
  generateToken,
  verifyToken,
  parseCookies,
  extractToken,
  setAuthCookie,
  clearAuthCookie,
} from './auth.ts';

type Handler = (req: express.Request, res: express.Response) => Promise<unknown> | unknown;

/** Express 4 不会自动捕获 async 异常，这里统一包装并交给错误中间件 */
const ah =
  (fn: Handler): express.RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res)).catch(next);
  };

/* ------------------------------ 映射与工具函数 ------------------------------ */

interface CategoryRow {
  id: string;
  name: string;
  icon_name: string | null;
  sort_order: number | null;
  is_private: number | null;
  created_at: number | string | null;
}

interface BookmarkRow {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category_id: string;
  icon: string | null;
  is_pinned: number | null;
  clicks: number | null;
  tags: string | null;
  created_at: number | string | null;
}

interface SettingRow {
  key: string;
  value: string;
}

interface CategoryDTO {
  id: string;
  name: string;
  iconName: string;
  sortOrder: number;
  isPrivate: boolean;
}

interface BookmarkDTO {
  id: string;
  title: string;
  url: string;
  description: string;
  categoryId: string;
  icon: string;
  isPinned: boolean;
  clicks: number;
  tags: string[];
  createdAt: number;
}

function mapCategory(row: CategoryRow): CategoryDTO {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    iconName: row.icon_name || 'Folder',
    sortOrder: Number(row.sort_order || 0),
    isPrivate: Boolean(Number(row.is_private)),
  };
}

function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((t) => String(t)).filter((t) => t.length > 0);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((t) => String(t)).filter((t) => t.length > 0);
    } catch {
      /* 非法 JSON 视为空标签 */
    }
  }
  return [];
}

function mapBookmark(row: BookmarkRow): BookmarkDTO {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    url: String(row.url ?? ''),
    description: row.description || '',
    categoryId: String(row.category_id ?? ''),
    icon: row.icon || '',
    isPinned: Boolean(Number(row.is_pinned)),
    clicks: Number(row.clicks || 0),
    tags: parseTags(row.tags),
    createdAt: Number(row.created_at || 0),
  };
}

function toInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(obj: Record<string, any>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;
}

const MAX_KEY_LENGTH = 128;

async function getAuthState(): Promise<{ hasAdminPassword: boolean; adminPasswordHash: string }> {
  const rows = await query<any[]>('SELECT password_hash FROM admin_auth WHERE id = ? LIMIT 1', ['admin']);
  const hash = rows[0]?.password_hash ? String(rows[0].password_hash) : '';
  return { hasAdminPassword: Boolean(hash), adminPasswordHash: hash };
}

/** 尚未设置管理员密码时视为“初始化模式”，允许直接写入（与原 Cloudflare 版本行为一致） */
function isRequestAuthenticated(req: express.Request, hasAdminPassword: boolean): boolean {
  if (!hasAdminPassword) return true;
  return verifyToken(extractToken(req));
}

function computeETag(payload: unknown, flags: string): string {
  const hash = crypto.createHash('md5').update(JSON.stringify(payload)).update('|').update(flags).digest('hex');
  return `W/"${hash}"`;
}

function ifNoneMatchHit(header: string | string[] | undefined, etag: string): boolean {
  if (!header) return false;
  const raw = Array.isArray(header) ? header.join(',') : header;
  return raw
    .split(',')
    .map((t) => t.trim())
    .some((t) => t === '*' || t === etag || t.replace(/^W\//, '') === etag.replace(/^W\//, ''));
}

/* ------------------------------ 登录失败限流（内存级） ------------------------------ */

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;
const loginFailures = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: express.Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').toString();
}

function getLoginBlockRemaining(ip: string): number {
  const entry = loginFailures.get(ip);
  if (!entry) return 0;
  if (Date.now() > entry.resetAt) {
    loginFailures.delete(ip);
    return 0;
  }
  return entry.count >= LOGIN_MAX_FAILURES ? entry.resetAt - Date.now() : 0;
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  if (loginFailures.size > 5000) {
    for (const [key, value] of loginFailures) {
      if (now > value.resetAt) loginFailures.delete(key);
    }
  }
  const entry = loginFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    loginFailures.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip: string): void {
  loginFailures.delete(ip);
}

/* ------------------------------ 路由 ------------------------------ */

export function createApiRouter(): express.Router {
  const router = express.Router();

  /* ---------- 健康检查 ---------- */
  router.get(
    '/health',
    ah(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const cookies = parseCookies(req);
      try {
        await query('SELECT 1');
        const { hasAdminPassword } = await getAuthState();
        res.json({
          status: 'ok',
          backend: 'node-mysql',
          database: 'mysql',
          dbConnected: true,
          // 前端通过 isD1Bound !== false 判断云端存储是否可用，保留该字段以兼容现有前端
          isD1Bound: true,
          hasAdminPassword,
          hasAuthCookie: Boolean(cookies['auth_token']),
        });
      } catch (err: any) {
        console.error('[api] health check 数据库不可用:', err?.message || err);
        res.status(503).json({
          status: 'error',
          backend: 'node-mysql',
          database: 'mysql',
          dbConnected: false,
          isD1Bound: false,
          message: 'MySQL 数据库暂时不可用',
        });
      }
    })
  );

  /* ---------- 认证 ---------- */

  // POST /api/auth/login
  router.post(
    '/auth/login',
    ah(async (req, res) => {
      const body = isPlainObject(req.body) ? req.body : {};
      const password = String(body.password ?? '');
      const remember = body.remember !== false;
      const { hasAdminPassword, adminPasswordHash } = await getAuthState();

      if (!hasAdminPassword) {
        const token = generateToken();
        setAuthCookie(res, token, remember ? 30 : 1);
        res.json({ status: 'ok', token, message: '登录成功（未设置密码模式）', cookieEnabled: true });
        return;
      }

      const ip = clientIp(req);
      const blockedMs = getLoginBlockRemaining(ip);
      if (blockedMs > 0) {
        res.setHeader('Retry-After', String(Math.ceil(blockedMs / 1000)));
        res.status(429).json({
          status: 'error',
          code: 'TOO_MANY_ATTEMPTS',
          message: `密码错误次数过多，请 ${Math.ceil(blockedMs / 60000)} 分钟后再试`,
        });
        return;
      }

      const inputHash = hashPassword(password);
      if (safeEqual(inputHash, adminPasswordHash)) {
        clearLoginFailures(ip);
        const token = generateToken();
        setAuthCookie(res, token, remember ? 30 : 1);
        res.json({
          status: 'ok',
          token,
          message: remember ? '验证成功并已写入免密登录 Cookie (30天)' : '验证成功，本次登录有效期 1 天',
          cookieEnabled: true,
        });
      } else {
        recordLoginFailure(ip);
        res.status(401).json({ status: 'error', message: '密码错误，请重新输入' });
      }
    })
  );

  // POST /api/auth/logout
  router.post('/auth/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ status: 'ok', message: '已安全退出登录并清除 Cookie' });
  });

  // GET|POST /api/auth/verify
  router.all(
    '/auth/verify',
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      const cookies = parseCookies(req);
      res.json({
        status: 'ok',
        valid: isRequestAuthenticated(req, hasAdminPassword),
        hasAdminPassword,
        hasCookie: Boolean(cookies['auth_token']),
      });
    })
  );

  // POST /api/auth/password
  router.post(
    '/auth/password',
    ah(async (req, res) => {
      const body = isPlainObject(req.body) ? req.body : {};
      const newPassword = String(body.password ?? '').trim();
      const currentPassword = String(body.currentPassword ?? '');

      if (!newPassword || newPassword.length < 3) {
        res.status(400).json({ status: 'error', message: '新密码长度至少需要 3 个字符' });
        return;
      }
      if (newPassword.length > 128) {
        res.status(400).json({ status: 'error', message: '新密码长度不能超过 128 个字符' });
        return;
      }

      const { hasAdminPassword, adminPasswordHash } = await getAuthState();
      if (hasAdminPassword) {
        const authed = isRequestAuthenticated(req, true);
        const currentValid = Boolean(currentPassword) && safeEqual(hashPassword(currentPassword), adminPasswordHash);
        if (!authed && !currentValid) {
          res.status(401).json({ status: 'error', message: '原密码验证失败或缺少管理员权限' });
          return;
        }
      }

      const now = Date.now();
      const newHash = hashPassword(newPassword);
      await query(
        `INSERT INTO admin_auth (id, password_hash, hint, created_at, updated_at)
         VALUES ('admin', ?, '', ?, ?) AS new
         ON DUPLICATE KEY UPDATE password_hash = new.password_hash, updated_at = new.updated_at`,
        [newHash, now, now]
      );

      const token = generateToken();
      setAuthCookie(res, token, 30);
      res.json({ status: 'ok', token, message: '管理密码已成功设置并保持登录状态', cookieEnabled: true });
    })
  );

  /* ---------- 读取全量数据 ---------- */

  // GET /api/data
  router.get(
    ['/data', '/'],
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      const authed = isRequestAuthenticated(req, hasAdminPassword);

      const catRows = await query<CategoryRow[]>('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
      const bmRows = await query<BookmarkRow[]>(
        'SELECT * FROM bookmarks ORDER BY is_pinned DESC, clicks DESC, created_at DESC'
      );
      const setRows = await query<SettingRow[]>('SELECT `key`, `value` FROM settings');

      let categories = catRows.map(mapCategory);
      let bookmarks = bmRows.map(mapBookmark);

      // 未授权访问时过滤私密分类及其书签
      if (!authed) {
        const privateCatIds = new Set(categories.filter((c) => c.isPrivate).map((c) => c.id));
        categories = categories.filter((c) => !c.isPrivate);
        bookmarks = bookmarks.filter((b) => !privateCatIds.has(b.categoryId));
      }

      const settings: Record<string, any> = {};
      for (const s of setRows) {
        if (s.key === 'adminPassword') continue; // 永不泄露密码
        try {
          settings[s.key] = JSON.parse(s.value);
        } catch {
          settings[s.key] = s.value;
        }
      }
      delete settings.adminPassword;

      const payload = { categories, bookmarks, settings, hasAdminPassword };
      const etag = computeETag(payload, `authed=${authed ? 1 : 0}`);

      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

      if (ifNoneMatchHit(req.headers['if-none-match'], etag)) {
        res.status(304).end();
        return;
      }

      res.json({
        status: 'ok',
        backend: 'node-mysql',
        isD1Bound: true,
        isAuthenticated: authed,
        data: payload,
      });
    })
  );

  /* ---------- 书签 ---------- */

  // POST /api/bookmarks（新增或更新，支持部分字段更新）
  router.post(
    '/bookmarks',
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      if (!isRequestAuthenticated(req, hasAdminPassword)) {
        res.status(401).json({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
        });
        return;
      }

      const body = isPlainObject(req.body) ? req.body : {};
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'Invalid bookmark payload: 缺少 id' });
        return;
      }
      if (id.length > MAX_KEY_LENGTH) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'id 长度不能超过 128 个字符' });
        return;
      }

      const existingRows = await query<BookmarkRow[]>('SELECT * FROM bookmarks WHERE id = ? LIMIT 1', [id]);
      const existing = existingRows[0] ? mapBookmark(existingRows[0]) : null;

      const title = String(hasOwn(body, 'title') ? body.title : existing?.title ?? '').trim();
      const url = String(hasOwn(body, 'url') ? body.url : existing?.url ?? '').trim();
      if (!title || !url) {
        res.status(400).json({
          status: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Invalid bookmark payload: title 与 url 不能为空',
        });
        return;
      }
      if (title.length > 500) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'title 长度不能超过 500 个字符' });
        return;
      }
      if (url.length > 2000) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'url 长度不能超过 2000 个字符' });
        return;
      }

      let categoryId = String(hasOwn(body, 'categoryId') ? body.categoryId ?? '' : existing?.categoryId ?? '').trim();
      if (!categoryId) {
        const fallbackCat = await query<any[]>('SELECT id FROM categories ORDER BY sort_order ASC, id ASC LIMIT 1');
        categoryId = fallbackCat[0]?.id ? String(fallbackCat[0].id) : '';
      }
      if (!categoryId) {
        res.status(400).json({
          status: 'error',
          code: 'CATEGORY_NOT_FOUND',
          message: '尚未创建任何分类，请先创建分类再添加书签',
        });
        return;
      }
      const catRows = await query<any[]>('SELECT id FROM categories WHERE id = ? LIMIT 1', [categoryId]);
      if (catRows.length === 0) {
        res.status(400).json({
          status: 'error',
          code: 'CATEGORY_NOT_FOUND',
          message: `分类不存在：${categoryId}`,
        });
        return;
      }

      const rawTags = hasOwn(body, 'tags') ? body.tags : existing?.tags ?? [];
      const tags = parseTags(Array.isArray(rawTags) ? rawTags : rawTags ?? []);
      if (tags.length > 50) tags.length = 50;

      const clicks = Math.max(0, toInt(hasOwn(body, 'clicks') ? body.clicks : existing?.clicks ?? 0, 0));
      const isPinned = Boolean(hasOwn(body, 'isPinned') ? body.isPinned : existing?.isPinned ?? false);
      const description = String(hasOwn(body, 'description') ? body.description ?? '' : existing?.description ?? '');
      const icon = String(hasOwn(body, 'icon') ? body.icon ?? '' : existing?.icon ?? '');
      const createdAt = existing
        ? existing.createdAt
        : Number.isFinite(Number(body.createdAt)) && Number(body.createdAt) > 0
          ? Number(body.createdAt)
          : Date.now();

      await query(UPSERT_BOOKMARK_SQL, [
        id,
        title,
        url,
        description,
        categoryId,
        icon,
        isPinned ? 1 : 0,
        clicks,
        JSON.stringify(tags),
        createdAt,
      ]);

      res.json({ status: 'ok', id });
    })
  );

  const deleteBookmark = async (req: express.Request, res: express.Response) => {
    const { hasAdminPassword } = await getAuthState();
    if (!isRequestAuthenticated(req, hasAdminPassword)) {
      res.status(401).json({
        status: 'error',
        code: 'UNAUTHORIZED',
        message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
      });
      return;
    }
    const body = isPlainObject(req.body) ? req.body : {};
    const rawId = req.params.id ?? body.id ?? req.query.id ?? '';
    const id = String(rawId).trim();
    if (!id) {
      res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'Missing bookmark ID' });
      return;
    }
    await query('DELETE FROM bookmarks WHERE id = ?', [id]);
    res.json({ status: 'ok', deletedId: id });
  };

  // DELETE /api/bookmarks/:id
  router.delete('/bookmarks/:id', ah(deleteBookmark));
  // POST /api/bookmarks/delete
  router.post('/bookmarks/delete', ah(deleteBookmark));

  /* ---------- 分类 ---------- */

  // POST /api/categories（新增或更新）
  router.post(
    '/categories',
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      if (!isRequestAuthenticated(req, hasAdminPassword)) {
        res.status(401).json({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
        });
        return;
      }

      const body = isPlainObject(req.body) ? req.body : {};
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!id || !name) {
        res.status(400).json({
          status: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Invalid category payload: id 与 name 不能为空',
        });
        return;
      }
      if (id.length > MAX_KEY_LENGTH) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'id 长度不能超过 128 个字符' });
        return;
      }
      if (name.length > 250) {
        res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'name 长度不能超过 250 个字符' });
        return;
      }

      const existingRows = await query<CategoryRow[]>('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
      const existing = existingRows[0] ? mapCategory(existingRows[0]) : null;

      const iconName = String(hasOwn(body, 'iconName') ? body.iconName ?? 'Folder' : existing?.iconName ?? 'Folder') || 'Folder';
      const sortOrder = toInt(hasOwn(body, 'sortOrder') ? body.sortOrder : existing?.sortOrder ?? 0, 0);
      const isPrivate = Boolean(hasOwn(body, 'isPrivate') ? body.isPrivate : existing?.isPrivate ?? false);

      await query(UPSERT_CATEGORY_SQL, [
        id,
        name,
        iconName.slice(0, 120),
        sortOrder,
        isPrivate ? 1 : 0,
        existingRows[0] ? Number(existingRows[0].created_at) || Date.now() : Date.now(),
      ]);

      res.json({ status: 'ok', id });
    })
  );

  const deleteCategory = async (req: express.Request, res: express.Response) => {
    const { hasAdminPassword } = await getAuthState();
    if (!isRequestAuthenticated(req, hasAdminPassword)) {
      res.status(401).json({
        status: 'error',
        code: 'UNAUTHORIZED',
        message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
      });
      return;
    }
    const body = isPlainObject(req.body) ? req.body : {};
    const rawId = req.params.id ?? body.id ?? req.query.id ?? '';
    const id = String(rawId).trim();
    if (!id) {
      res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: 'Missing category ID' });
      return;
    }

    await withTransaction(async (conn) => {
      const [firstRows] = await conn.query(
        'SELECT id FROM categories WHERE id <> ? ORDER BY sort_order ASC, id ASC LIMIT 1',
        [id]
      );
      const fallbackId = (firstRows as any[])[0]?.id ? String((firstRows as any[])[0].id) : 'fav';
      // 该分类下的书签迁移到兜底分类，再删除分类（对应原 D1 版本行为）
      await conn.query('UPDATE bookmarks SET category_id = ? WHERE category_id = ?', [fallbackId, id]);
      await conn.query('DELETE FROM categories WHERE id = ?', [id]);
    });

    res.json({ status: 'ok', deletedId: id });
  };

  // DELETE /api/categories/:id
  router.delete('/categories/:id', ah(deleteCategory));
  // POST /api/categories/delete
  router.post('/categories/delete', ah(deleteCategory));

  /* ---------- 设置 ---------- */

  // POST /api/settings（按 key 合并）
  router.post(
    '/settings',
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      if (!isRequestAuthenticated(req, hasAdminPassword)) {
        res.status(401).json({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
        });
        return;
      }

      const body = isPlainObject(req.body) ? req.body : {};
      const entries = Object.entries(body).filter(([key]) => key !== 'adminPassword');
      for (const [key] of entries) {
        if (!key.trim() || key.length > MAX_KEY_LENGTH) {
          res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: `设置项 key 不合法：${key}` });
          return;
        }
      }
      if (entries.length === 0) {
        res.json({ status: 'ok' });
        return;
      }

      const now = Date.now();
      await withTransaction(async (conn) => {
        for (const [key, value] of entries) {
          await conn.query(UPSERT_SETTING_SQL, [key, JSON.stringify(value ?? null), now]);
        }
      });

      res.json({ status: 'ok' });
    })
  );

  /* ---------- 全量同步 ---------- */

  // POST /api/sync（事务内全量覆盖：分类、书签、设置）
  router.post(
    '/sync',
    ah(async (req, res) => {
      const { hasAdminPassword } = await getAuthState();
      if (!isRequestAuthenticated(req, hasAdminPassword)) {
        res.status(401).json({
          status: 'error',
          code: 'UNAUTHORIZED',
          message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
        });
        return;
      }

      const body = isPlainObject(req.body) ? req.body : {};
      const rawCategories = Array.isArray(body.categories) ? body.categories : [];
      const rawBookmarks = Array.isArray(body.bookmarks) ? body.bookmarks : [];
      const rawSettings = isPlainObject(body.settings) ? body.settings : {};

      // 校验并整理分类
      const categories: Array<{ id: string; name: string; iconName: string; sortOrder: number; isPrivate: boolean }> = [];
      for (let i = 0; i < rawCategories.length; i++) {
        const c = rawCategories[i];
        const id = isPlainObject(c) && typeof c.id === 'string' ? c.id.trim() : '';
        const name = isPlainObject(c) && typeof c.name === 'string' ? c.name.trim() : '';
        if (!id || !name || id.length > MAX_KEY_LENGTH || name.length > 250) {
          res.status(400).json({
            status: 'error',
            code: 'INVALID_PAYLOAD',
            message: `categories[${i}] 不合法：需要 id 与 name（id ≤ 128 字符，name ≤ 250 字符）`,
          });
          return;
        }
        categories.push({
          id,
          name,
          iconName: String(c.iconName || 'Folder').slice(0, 120),
          sortOrder: toInt(c.sortOrder, 0),
          isPrivate: Boolean(c.isPrivate),
        });
      }

      // 校验并整理书签
      const bookmarks: Array<{
        id: string;
        title: string;
        url: string;
        description: string;
        categoryId: string;
        icon: string;
        isPinned: boolean;
        clicks: number;
        tags: string[];
        createdAt: number;
      }> = [];
      for (let i = 0; i < rawBookmarks.length; i++) {
        const b = rawBookmarks[i];
        const id = isPlainObject(b) && typeof b.id === 'string' ? b.id.trim() : '';
        const title = isPlainObject(b) && typeof b.title === 'string' ? b.title.trim() : '';
        const url = isPlainObject(b) && typeof b.url === 'string' ? b.url.trim() : '';
        const categoryId = isPlainObject(b) && typeof b.categoryId === 'string' ? b.categoryId.trim() : '';
        if (!id || !title || !url || !categoryId || id.length > MAX_KEY_LENGTH || title.length > 500 || url.length > 2000) {
          res.status(400).json({
            status: 'error',
            code: 'INVALID_PAYLOAD',
            message: `bookmarks[${i}] 不合法：需要 id、title、url、categoryId`,
          });
          return;
        }
        bookmarks.push({
          id,
          title,
          url,
          description: String(b.description ?? ''),
          categoryId,
          icon: String(b.icon ?? ''),
          isPinned: Boolean(b.isPinned),
          clicks: Math.max(0, toInt(b.clicks, 0)),
          tags: parseTags(b.tags),
          createdAt: Number.isFinite(Number(b.createdAt)) && Number(b.createdAt) > 0 ? Number(b.createdAt) : Date.now(),
        });
      }

      const settingEntries = Object.entries(rawSettings).filter(([key]) => key !== 'adminPassword');
      for (const [key] of settingEntries) {
        if (!key.trim() || key.length > MAX_KEY_LENGTH) {
          res.status(400).json({ status: 'error', code: 'INVALID_PAYLOAD', message: `设置项 key 不合法：${key}` });
          return;
        }
      }

      const now = Date.now();

      await withTransaction(async (conn) => {
        // 1) 分类：非空时先清理不在列表中的旧分类，再批量 UPSERT
        if (categories.length > 0) {
          const catIds = categories.map((c) => c.id);
          await conn.query('DELETE FROM categories WHERE id NOT IN (?)', [catIds]);
          const catRows = categories.map((c) => [c.id, c.name, c.iconName, c.sortOrder, c.isPrivate ? 1 : 0, now]);
          await conn.query(UPSERT_CATEGORY_BULK_SQL, [catRows]);
        }

        // 2) 书签：非空时先清理不在列表中的旧书签，再批量 UPSERT
        if (bookmarks.length > 0) {
          const bmIds = bookmarks.map((b) => b.id);
          await conn.query('DELETE FROM bookmarks WHERE id NOT IN (?)', [bmIds]);
          const bmRows = bookmarks.map((b) => [
            b.id,
            b.title,
            b.url,
            b.description,
            b.categoryId,
            b.icon,
            b.isPinned ? 1 : 0,
            b.clicks,
            JSON.stringify(b.tags),
            b.createdAt,
          ]);
          await conn.query(UPSERT_BOOKMARK_BULK_SQL, [bmRows]);
        }

        // 3) 设置：按 key 合并写入
        for (const [key, value] of settingEntries) {
          await conn.query(UPSERT_SETTING_SQL, [key, JSON.stringify(value ?? null), now]);
        }
      });

      res.json({ status: 'ok', synced: true });
    })
  );

  /* ---------- 兜底 ---------- */
  router.use((_req, res) => {
    res.status(404).json({ status: 'error', code: 'NOT_FOUND', message: '接口不存在' });
  });

  return router;
}
