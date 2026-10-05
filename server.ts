import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { DEFAULT_CATEGORIES, DEFAULT_BOOKMARKS, DEFAULT_SETTINGS } from './src/data/defaultData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '10mb' }));

  // In-memory data store with default seed
  let categories = [...DEFAULT_CATEGORIES];
  let bookmarks = [...DEFAULT_BOOKMARKS];
  let settings: Record<string, any> = { ...DEFAULT_SETTINGS };
  delete settings.adminPassword; // ensure password is never kept in settings object

  // Server secret for signing tokens - stable fallback so tokens remain valid across server restarts
  const SERVER_SECRET = process.env.AUTH_SECRET || 'nexus_acrylic_nav_cookie_secret_2026';
  const PASSWORD_SALT = 'nexus_salt_v1';

  let adminPasswordHash = '';
  let version = 1;

  // Load persistent store if exists
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        categories = parsed.categories;
      }
      if (Array.isArray(parsed.bookmarks)) {
        bookmarks = parsed.bookmarks;
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
        delete settings.adminPassword;
      }
      if (typeof parsed.adminPasswordHash === 'string') {
        adminPasswordHash = parsed.adminPasswordHash;
      }
      if (typeof parsed.version === 'number') {
        version = parsed.version;
      }
    }
  } catch (loadErr) {
    console.warn('Could not read store file:', loadErr);
  }

  function saveStore() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const safeSettings = { ...settings };
      delete safeSettings.adminPassword;
      const payload = {
        categories,
        bookmarks,
        settings: safeSettings,
        adminPasswordHash,
        version,
        updatedAt: Date.now(),
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), 'utf-8');
    } catch (saveErr) {
      console.warn('Could not save store file:', saveErr);
    }
  }

  function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(`${PASSWORD_SALT}:${password}`).digest('hex');
  }

  function generateToken(): string {
    const timestamp = Date.now();
    const random = crypto.randomBytes(16).toString('hex');
    const signature = crypto.createHmac('sha256', SERVER_SECRET).update(`${timestamp}:${random}`).digest('hex');
    return `${timestamp}.${random}.${signature}`;
  }

  function verifyToken(token: string | undefined): boolean {
    if (!token) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const [timestampStr, random, signature] = parts;
    const timestamp = parseInt(timestampStr, 10);
    // Token expires in 30 days for comfortable cookie persistence
    if (isNaN(timestamp) || Date.now() - timestamp > 30 * 24 * 60 * 60 * 1000) {
      return false;
    }
    const expectedSignature = crypto.createHmac('sha256', SERVER_SECRET).update(`${timestamp}:${random}`).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
    } catch {
      return false;
    }
  }

  function parseCookies(req: express.Request): Record<string, string> {
    const list: Record<string, string> = {};
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) return list;
    cookieHeader.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const name = parts[0]?.trim();
      if (!name) return;
      const value = parts.slice(1).join('=').trim();
      try {
        list[name] = decodeURIComponent(value);
      } catch {
        list[name] = value;
      }
    });
    return list;
  }

  function setAuthCookie(res: express.Response, token: string, maxAgeDays = 30) {
    const maxAgeSeconds = Math.max(1, maxAgeDays) * 24 * 60 * 60;
    res.setHeader('Set-Cookie', [
      `auth_token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`,
    ]);
  }

  function clearAuthCookie(res: express.Response) {
    res.setHeader('Set-Cookie', [
      `auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`,
    ]);
  }

  function extractToken(req: express.Request): string | undefined {
    // 1. Authorization header (Bearer token)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    // 2. Custom header
    const tokenHeader = req.headers['x-auth-token'];
    if (typeof tokenHeader === 'string' && tokenHeader.trim()) {
      return tokenHeader.trim();
    }
    // 3. Cookie header (auth_token)
    const cookies = parseCookies(req);
    if (cookies['auth_token']) {
      return cookies['auth_token'].trim();
    }
    // 4. Query param
    const tokenQuery = req.query.token;
    if (typeof tokenQuery === 'string' && tokenQuery.trim()) {
      return tokenQuery.trim();
    }
    return undefined;
  }

  function isAuthenticated(req: express.Request): boolean {
    if (!adminPasswordHash) {
      // If no password is set yet, considered authenticated for setup
      return true;
    }
    const token = extractToken(req);
    return verifyToken(token);
  }

  // Auth Middleware for protected write operations
  const requireAuth: express.RequestHandler = (req, res, next) => {
    if (!adminPasswordHash) {
      return next(); // allow initial setup if no password set yet
    }
    if (isAuthenticated(req)) {
      return next();
    }
    res.status(401).json({
      status: 'error',
      code: 'UNAUTHORIZED',
      message: '未授权：请提供有效的管理员鉴权 Token 或登录 Cookie',
    });
  };

  const getETag = (isAuthed: boolean) => {
    const hash = crypto
      .createHash('md5')
      .update(`${version}-${categories.length}-${bookmarks.length}-${isAuthed ? 'admin' : 'guest'}`)
      .digest('hex');
    return `W/"${hash}"`;
  };

  // API Routes
  const apiRouter = express.Router();

  // Health check
  apiRouter.get('/health', (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    const cookies = parseCookies(req);
    res.json({
      status: 'ok',
      isD1Bound: true,
      hasAdminPassword: Boolean(adminPasswordHash),
      hasAuthCookie: Boolean(cookies['auth_token']),
    });
  });

  // POST /api/auth/login
  apiRouter.post('/auth/login', (req, res) => {
    const { password = '', remember = true } = req.body || {};
    if (!adminPasswordHash) {
      // No password configured yet, allow login and provide a token with cookie
      const token = generateToken();
      setAuthCookie(res, token, remember ? 30 : 1);
      res.json({ status: 'ok', token, message: '登录成功（未设置密码模式）', cookieEnabled: true });
      return;
    }

    const inputHash = hashPassword(String(password));
    if (inputHash === adminPasswordHash) {
      const token = generateToken();
      setAuthCookie(res, token, remember ? 30 : 1);
      res.json({ status: 'ok', token, message: '验证成功并已写入免密登录 Cookie (30天)', cookieEnabled: true });
    } else {
      res.status(401).json({ status: 'error', message: '密码错误，请重新输入' });
    }
  });

  // POST /api/auth/logout
  apiRouter.post('/auth/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ status: 'ok', message: '已安全退出登录并清除 Cookie' });
  });

  // GET or POST /api/auth/verify
  apiRouter.all('/auth/verify', (req, res) => {
    const isAuthed = isAuthenticated(req);
    const cookies = parseCookies(req);
    res.json({
      status: 'ok',
      valid: isAuthed,
      hasAdminPassword: Boolean(adminPasswordHash),
      hasCookie: Boolean(cookies['auth_token']),
    });
  });

  // POST /api/auth/password
  apiRouter.post('/auth/password', (req, res) => {
    const { password = '', currentPassword = '' } = req.body || {};
    const newPassword = String(password).trim();

    if (!newPassword || newPassword.length < 3) {
      res.status(400).json({ status: 'error', message: '新密码长度至少需要 3 个字符' });
      return;
    }

    if (adminPasswordHash) {
      // Must either have a valid token OR match the current password
      const authed = isAuthenticated(req);
      const currentValid = currentPassword && hashPassword(String(currentPassword)) === adminPasswordHash;
      if (!authed && !currentValid) {
        res.status(401).json({ status: 'error', message: '原密码验证失败或缺少管理员权限' });
        return;
      }
    }

    adminPasswordHash = hashPassword(newPassword);
    version++;
    saveStore();
    const token = generateToken();
    setAuthCookie(res, token, 30);
    res.json({ status: 'ok', token, message: '管理密码已成功设置并保持登录状态', cookieEnabled: true });
  });

  // GET /api/data with ETag & strict permission filtering
  apiRouter.get(['/data', '/'], (req, res) => {
    const authed = isAuthenticated(req);
    const etag = getETag(authed);
    const ifNoneMatch = req.headers['if-none-match'];

    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

    if (ifNoneMatch && ifNoneMatch === etag) {
      res.status(304).end();
      return;
    }

    // Filter categories and bookmarks if not authenticated
    let responseCategories = categories;
    let responseBookmarks = bookmarks;

    if (!authed) {
      // Strip private categories
      const privateCatIds = new Set(categories.filter((c) => c.isPrivate).map((c) => c.id));
      responseCategories = categories.filter((c) => !c.isPrivate);
      responseBookmarks = bookmarks.filter((b) => !privateCatIds.has(b.categoryId));
    }

    // Ensure settings never exposes password
    const safeSettings = { ...settings };
    delete safeSettings.adminPassword;

    res.json({
      status: 'ok',
      isD1Bound: true,
      isAuthenticated: authed,
      data: {
        categories: responseCategories,
        bookmarks: responseBookmarks,
        settings: safeSettings,
        hasAdminPassword: Boolean(adminPasswordHash),
      },
    });
  });

  // POST /api/bookmarks (Protected)
  apiRouter.post('/bookmarks', requireAuth, (req, res) => {
    const bookmark = req.body;
    if (!bookmark || !bookmark.id) {
      res.status(400).json({ status: 'error', message: 'Invalid bookmark payload' });
      return;
    }
    const idx = bookmarks.findIndex((b) => b.id === bookmark.id);
    if (idx >= 0) {
      bookmarks[idx] = { ...bookmarks[idx], ...bookmark };
    } else {
      bookmarks.unshift({
        ...bookmark,
        createdAt: bookmark.createdAt || Date.now(),
      });
    }
    version++;
    saveStore();
    res.json({ status: 'ok', id: bookmark.id });
  });

  // DELETE /api/bookmarks/:id OR POST /api/bookmarks/delete (Protected)
  const deleteBookmarkHandler = (id: string, res: express.Response) => {
    if (!id) {
      res.status(400).json({ status: 'error', message: 'Missing bookmark ID' });
      return;
    }
    bookmarks = bookmarks.filter((b) => b.id !== id);
    version++;
    saveStore();
    res.json({ status: 'ok', deletedId: id });
  };

  apiRouter.delete('/bookmarks/:id', requireAuth, (req, res) => {
    deleteBookmarkHandler(req.params.id, res);
  });

  apiRouter.post('/bookmarks/delete', requireAuth, (req, res) => {
    const id = req.body?.id || (req.query?.id as string);
    deleteBookmarkHandler(id, res);
  });

  // POST /api/categories (Protected)
  apiRouter.post('/categories', requireAuth, (req, res) => {
    const category = req.body;
    if (!category || !category.id) {
      res.status(400).json({ status: 'error', message: 'Invalid category payload' });
      return;
    }
    const idx = categories.findIndex((c) => c.id === category.id);
    if (idx >= 0) {
      categories[idx] = { ...categories[idx], ...category };
    } else {
      categories.push(category);
    }
    version++;
    saveStore();
    res.json({ status: 'ok', id: category.id });
  });

  // DELETE /api/categories/:id OR POST /api/categories/delete (Protected)
  const deleteCategoryHandler = (id: string, res: express.Response) => {
    if (!id) {
      res.status(400).json({ status: 'error', message: 'Missing category ID' });
      return;
    }
    categories = categories.filter((c) => c.id !== id);
    const fallbackId = categories[0]?.id || 'fav';
    bookmarks = bookmarks.map((b) => (b.categoryId === id ? { ...b, categoryId: fallbackId } : b));
    version++;
    saveStore();
    res.json({ status: 'ok', deletedId: id });
  };

  apiRouter.delete('/categories/:id', requireAuth, (req, res) => {
    deleteCategoryHandler(req.params.id, res);
  });

  apiRouter.post('/categories/delete', requireAuth, (req, res) => {
    const id = req.body?.id || (req.query?.id as string);
    deleteCategoryHandler(id, res);
  });

  // POST /api/settings (Protected)
  apiRouter.post('/settings', requireAuth, (req, res) => {
    const body = req.body || {};
    const safeBody = { ...body };
    delete safeBody.adminPassword; // handled exclusively through /api/auth/password
    settings = { ...settings, ...safeBody };
    version++;
    saveStore();
    res.json({ status: 'ok' });
  });

  // POST /api/sync (Protected)
  apiRouter.post('/sync', requireAuth, (req, res) => {
    const { categories: newCats, bookmarks: newBms, settings: newSettings } = req.body || {};
    if (Array.isArray(newCats)) categories = newCats;
    if (Array.isArray(newBms)) bookmarks = newBms;
    if (newSettings && typeof newSettings === 'object') {
      const safeNewSettings = { ...newSettings };
      delete safeNewSettings.adminPassword;
      settings = { ...settings, ...safeNewSettings };
    }
    version++;
    saveStore();
    res.json({ status: 'ok', synced: true });
  });

  app.use('/api', apiRouter);

  // Vite integration
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
