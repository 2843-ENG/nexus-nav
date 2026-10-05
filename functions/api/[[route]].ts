// Cloudflare Pages Function for D1 Database Integration with Advanced Security, Caching & Token Auth
// Binding in Cloudflare Pages dashboard: Variable name: DB, D1 Database: your-database-name

interface Env {
  DB: {
    prepare: (query: string) => {
      bind: (...args: any[]) => {
        all: () => Promise<{ results: any[] }>;
        first: () => Promise<any>;
        run: () => Promise<{ success: boolean; meta: any }>;
      };
      all: () => Promise<{ results: any[] }>;
      first: () => Promise<any>;
      run: () => Promise<{ success: boolean; meta: any }>;
    };
    batch: (statements: any[]) => Promise<any[]>;
  };
  AUTH_SECRET?: string;
}

const PASSWORD_SALT = 'nexus_salt_v1';
const DEFAULT_SECRET = 'nexus_d1_secure_key_2026';

// Helper: Web Crypto SHA-256
async function sha256(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Helper: Generate Token
async function generateToken(secret: string): Promise<string> {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const sig = await sha256(`${secret}:${timestamp}:${random}`);
  return `${timestamp}.${random}.${sig}`;
}

// Helper: Verify Token
async function verifyToken(token: string | null | undefined, secret: string): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [timestampStr, random, sig] = parts;
  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp) || Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000) {
    return false;
  }
  const expectedSig = await sha256(`${secret}:${timestamp}:${random}`);
  return sig === expectedSig;
}

function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const tokenHeader = request.headers.get('x-auth-token');
  if (tokenHeader && tokenHeader.trim()) {
    return tokenHeader.trim();
  }
  const cookieHeader = request.headers.get('Cookie');
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1].trim());
    }
  }
  const url = new URL(request.url);
  return url.searchParams.get('token');
}

// Fast lightweight string hash for ETag generation
function generateETag(obj: any): string {
  const str = typeof obj === 'string' ? obj : JSON.stringify(obj);
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
    hash |= 0;
  }
  return `W/"nav-${Math.abs(hash).toString(36)}-${str.length}"`;
}

// Ensure tables run only ONCE per Worker isolate lifecycle
let tablesEnsured = false;

async function ensureTables(db: any) {
  if (tablesEnsured) return;
  try {
    const stmts = [
      db.prepare(`
        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          icon_name TEXT DEFAULT 'Folder',
          sort_order INTEGER DEFAULT 0,
          is_private INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL
        );
      `),
      db.prepare(`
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
          created_at INTEGER NOT NULL
        );
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS admin_auth (
          id TEXT PRIMARY KEY,
          password_hash TEXT NOT NULL,
          hint TEXT DEFAULT '',
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `),
    ];

    if (typeof db.batch === 'function') {
      await db.batch(stmts);
    } else {
      for (const stmt of stmts) await stmt.run();
    }

    // Seed default categories if empty
    const catCount = await db.prepare('SELECT COUNT(*) as count FROM categories').first();
    if (!catCount || Number(catCount.count) === 0) {
      const seedStatements = [
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('fav', '常用推荐', 'Star', 1, 1700000000)`),
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('dev', '开发编程', 'Code2', 2, 1700000001)`),
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('ai', '人工智能', 'Sparkles', 3, 1700000002)`),
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('design', '设计灵感', 'Palette', 4, 1700000003)`),
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('office', '效率办公', 'Briefcase', 5, 1700000004)`),
        db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES ('media', '摸鱼资讯', 'Coffee', 6, 1700000005)`),
      ];
      if (typeof db.batch === 'function') {
        await db.batch(seedStatements);
      } else {
        for (const stmt of seedStatements) await stmt.run();
      }
    }
    tablesEnsured = true;
  } catch (initErr) {
    console.warn('Auto ensureTables error:', initErr);
  }
}

export const onRequest: any = async (context: {
  request: Request;
  env: Env;
  params: { route?: string[] };
}) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = (context.params?.route ? context.params.route.join('/') : url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+/, '').replace(/\/+$/, '');

  const secret = env.AUTH_SECRET || DEFAULT_SECRET;

  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, HEAD',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-auth-token, If-None-Match',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Check if D1 DB is bound
  if (!env.DB) {
    return new Response(
      JSON.stringify({
        status: 'error',
        message: 'Cloudflare D1 binding "DB" not found in Pages environment.',
        isD1Bound: false,
      }),
      { status: 503, headers: corsHeaders }
    );
  }

  // Fast Health Check
  if (path === 'health') {
    return new Response(JSON.stringify({ status: 'ok', isD1Bound: true }), {
      headers: corsHeaders,
    });
  }

  try {
    await ensureTables(env.DB);

    // Check admin auth state from database
    const authRecord = await env.DB.prepare('SELECT password_hash FROM admin_auth WHERE id = "admin"').first().catch(() => null);
    const hasAdminPassword = Boolean(authRecord?.password_hash);
    const adminPasswordHash = authRecord?.password_hash || '';

    const token = extractToken(request);
    const isAuthenticated = hasAdminPassword ? await verifyToken(token, secret) : true;

    // Helper: Require auth for mutating operations
    const checkMutationAuth = () => {
      if (hasAdminPassword && !isAuthenticated) {
        return new Response(
          JSON.stringify({
            status: 'error',
            code: 'UNAUTHORIZED',
            message: '未授权：请提供有效的管理员鉴权 Token',
          }),
          { status: 401, headers: corsHeaders }
        );
      }
      return null;
    };

    // 1. POST /api/auth/login
    if (request.method === 'POST' && path === 'auth/login') {
      const body = (await request.json().catch(() => ({}))) as any;
      const { password = '', remember = true } = body;
      const maxAge = (remember ? 30 : 1) * 24 * 60 * 60;

      if (!hasAdminPassword) {
        const issuedToken = await generateToken(secret);
        return new Response(JSON.stringify({ status: 'ok', token: issuedToken, message: '登录成功', cookieEnabled: true }), {
          headers: {
            ...corsHeaders,
            'Set-Cookie': `auth_token=${encodeURIComponent(issuedToken)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`,
          },
        });
      }

      const inputHash = await sha256(`${PASSWORD_SALT}:${password}`);
      if (inputHash === adminPasswordHash) {
        const issuedToken = await generateToken(secret);
        return new Response(JSON.stringify({ status: 'ok', token: issuedToken, message: '验证成功并已写入免密登录 Cookie (30天)', cookieEnabled: true }), {
          headers: {
            ...corsHeaders,
            'Set-Cookie': `auth_token=${encodeURIComponent(issuedToken)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`,
          },
        });
      } else {
        return new Response(JSON.stringify({ status: 'error', message: '密码错误，请重新输入' }), { status: 401, headers: corsHeaders });
      }
    }

    // 1.1 POST /api/auth/logout
    if (request.method === 'POST' && path === 'auth/logout') {
      return new Response(JSON.stringify({ status: 'ok', message: '已安全退出登录并清除 Cookie' }), {
        headers: {
          ...corsHeaders,
          'Set-Cookie': 'auth_token=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax',
        },
      });
    }

    // 2. GET or POST /api/auth/verify
    if (path === 'auth/verify') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          valid: isAuthenticated,
          hasAdminPassword,
        }),
        { headers: corsHeaders }
      );
    }

    // 3. POST /api/auth/password
    if (request.method === 'POST' && path === 'auth/password') {
      const body = (await request.json().catch(() => ({}))) as any;
      const { password = '', currentPassword = '' } = body;
      const newPassword = String(password).trim();

      if (!newPassword || newPassword.length < 3) {
        return new Response(JSON.stringify({ status: 'error', message: '新密码长度至少需要 3 个字符' }), { status: 400, headers: corsHeaders });
      }

      if (hasAdminPassword) {
        const currentHash = await sha256(`${PASSWORD_SALT}:${currentPassword}`);
        if (!isAuthenticated && currentHash !== adminPasswordHash) {
          return new Response(JSON.stringify({ status: 'error', message: '原密码验证失败或缺少管理员权限' }), { status: 401, headers: corsHeaders });
        }
      }

      const newHash = await sha256(`${PASSWORD_SALT}:${newPassword}`);
      const now = Date.now();

      await env.DB.prepare(
        `INSERT INTO admin_auth (id, password_hash, updated_at, created_at)
         VALUES ('admin', ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash, updated_at=excluded.updated_at`
      ).bind(newHash, now, now).run();

      const newToken = await generateToken(secret);
      return new Response(JSON.stringify({ status: 'ok', token: newToken, message: '管理密码已成功设置并保持登录状态', cookieEnabled: true }), {
        headers: {
          ...corsHeaders,
          'Set-Cookie': `auth_token=${encodeURIComponent(newToken)}; Path=/; Max-Age=2592000; SameSite=Lax`,
        },
      });
    }

    // 4. GET /api/data - fetch categories, bookmarks, settings (strictly filtered)
    if (request.method === 'GET' && (path === 'data' || path === '')) {
      const [catResult, bmResult, setResult] = await Promise.all([
        env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all(),
        env.DB.prepare('SELECT * FROM bookmarks ORDER BY is_pinned DESC, clicks DESC, created_at DESC').all(),
        env.DB.prepare('SELECT * FROM settings').all(),
      ]);

      let categories = (catResult.results || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        iconName: c.icon_name || 'Folder',
        sortOrder: Number(c.sort_order || 0),
        isPrivate: Boolean(c.is_private),
      }));

      let bookmarks = (bmResult.results || []).map((b: any) => ({
        id: b.id,
        title: b.title,
        url: b.url,
        description: b.description || '',
        categoryId: b.category_id,
        icon: b.icon || '',
        isPinned: Boolean(b.is_pinned),
        clicks: Number(b.clicks || 0),
        tags: b.tags ? JSON.parse(b.tags) : [],
        createdAt: Number(b.created_at || Date.now()),
      }));

      // If NOT authenticated, filter out private categories and their bookmarks
      if (!isAuthenticated) {
        const privateCatIds = new Set(categories.filter((c: any) => c.isPrivate).map((c: any) => c.id));
        categories = categories.filter((c: any) => !c.isPrivate);
        bookmarks = bookmarks.filter((b: any) => !privateCatIds.has(b.categoryId));
      }

      const settings: Record<string, any> = {};
      (setResult.results || []).forEach((s: any) => {
        if (s.key === 'adminPassword') return; // NEVER leak password
        try {
          settings[s.key] = JSON.parse(s.value);
        } catch {
          settings[s.key] = s.value;
        }
      });
      delete settings.adminPassword;

      const payload = {
        categories,
        bookmarks,
        settings,
        hasAdminPassword,
      };

      const etag = generateETag({ payload, isAuthenticated });
      const clientETag = request.headers.get('If-None-Match');
      if (clientETag && clientETag === etag) {
        return new Response(null, {
          status: 304,
          headers: {
            ...corsHeaders,
            ETag: etag,
            'Cache-Control': 'private, no-cache, no-store, must-revalidate',
          },
        });
      }

      return new Response(
        JSON.stringify({
          status: 'ok',
          isD1Bound: true,
          isAuthenticated,
          data: payload,
        }),
        {
          headers: {
            ...corsHeaders,
            ETag: etag,
            'Cache-Control': 'private, no-cache, no-store, must-revalidate',
          },
        }
      );
    }

    // 5. POST /api/bookmarks (Protected)
    if (request.method === 'POST' && path === 'bookmarks') {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      const body = (await request.json().catch(() => ({}))) as any;
      const { id, title, url: bmUrl, description = '', categoryId, icon = '', isPinned = false, clicks = 0, tags = [] } = body;

      if (!id || !title || !bmUrl) {
        return new Response(JSON.stringify({ status: 'error', message: 'Invalid bookmark payload' }), { status: 400, headers: corsHeaders });
      }

      await env.DB.prepare(
        `INSERT INTO bookmarks (id, title, url, description, category_id, icon, is_pinned, clicks, tags, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
         title=excluded.title, url=excluded.url, description=excluded.description,
         category_id=excluded.category_id, icon=excluded.icon, is_pinned=excluded.is_pinned,
         clicks=excluded.clicks, tags=excluded.tags`
      ).bind(
        id,
        title,
        bmUrl,
        description,
        categoryId,
        icon,
        isPinned ? 1 : 0,
        clicks,
        JSON.stringify(tags),
        Date.now()
      ).run();

      return new Response(JSON.stringify({ status: 'ok', id }), { headers: corsHeaders });
    }

    // 6. DELETE /api/bookmarks (Protected)
    if (
      (request.method === 'DELETE' && (path === 'bookmarks' || path.startsWith('bookmarks/'))) ||
      (request.method === 'POST' && path === 'bookmarks/delete')
    ) {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      let id = '';
      if (path.startsWith('bookmarks/')) {
        id = decodeURIComponent(path.slice('bookmarks/'.length).trim());
      } else {
        const body = (await request.json().catch(() => ({}))) as any;
        id = body?.id || url.searchParams.get('id') || '';
      }
      if (id) {
        await env.DB.prepare('DELETE FROM bookmarks WHERE id = ?').bind(id).run();
      }
      return new Response(JSON.stringify({ status: 'ok', deletedId: id }), { headers: corsHeaders });
    }

    // 7. POST /api/categories (Protected)
    if (request.method === 'POST' && path === 'categories') {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      const body = (await request.json().catch(() => ({}))) as any;
      const { id, name, iconName = 'Folder', sortOrder = 0, isPrivate = false } = body;

      if (!id || !name) {
        return new Response(JSON.stringify({ status: 'error', message: 'Invalid category payload' }), { status: 400, headers: corsHeaders });
      }

      await env.DB.prepare(
        `INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
         name=excluded.name, icon_name=excluded.icon_name, sort_order=excluded.sort_order, is_private=excluded.is_private`
      ).bind(id, name, iconName, sortOrder, isPrivate ? 1 : 0, Date.now()).run();

      return new Response(JSON.stringify({ status: 'ok', id }), { headers: corsHeaders });
    }

    // 8. DELETE /api/categories (Protected)
    if (
      (request.method === 'DELETE' && (path === 'categories' || path.startsWith('categories/'))) ||
      (request.method === 'POST' && path === 'categories/delete')
    ) {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      let id = '';
      if (path.startsWith('categories/')) {
        id = decodeURIComponent(path.slice('categories/'.length).trim());
      } else {
        const body = (await request.json().catch(() => ({}))) as any;
        id = body?.id || url.searchParams.get('id') || '';
      }

      if (id) {
        try {
          const firstCat = await env.DB.prepare('SELECT id FROM categories WHERE id != ? ORDER BY sort_order ASC LIMIT 1').bind(id).first();
          const fallbackId = firstCat?.id ? String(firstCat.id) : 'fav';
          const deleteStmts = [
            env.DB.prepare('UPDATE bookmarks SET category_id = ? WHERE category_id = ?').bind(fallbackId, id),
            env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id),
          ];
          if (typeof env.DB.batch === 'function') {
            await env.DB.batch(deleteStmts);
          } else {
            for (const s of deleteStmts) await s.run();
          }
        } catch {
          await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
        }
      }
      return new Response(JSON.stringify({ status: 'ok', deletedId: id }), { headers: corsHeaders });
    }

    // 9. POST /api/settings (Protected)
    if (request.method === 'POST' && path === 'settings') {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      const body = (await request.json().catch(() => ({}))) as any;
      const stmts: any[] = [];
      const now = Date.now();

      for (const [key, val] of Object.entries(body)) {
        if (key === 'adminPassword') continue; // handled via /api/auth/password
        stmts.push(
          env.DB.prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
          ).bind(key, JSON.stringify(val), now)
        );
      }

      if (stmts.length > 0) {
        if (typeof env.DB.batch === 'function') {
          await env.DB.batch(stmts);
        } else {
          for (const s of stmts) await s.run();
        }
      }

      return new Response(JSON.stringify({ status: 'ok' }), { headers: corsHeaders });
    }

    // 10. POST /api/sync (Protected)
    if (request.method === 'POST' && path === 'sync') {
      const authErr = checkMutationAuth();
      if (authErr) return authErr;

      const { categories = [], bookmarks = [], settings = {} } = (await request.json().catch(() => ({}))) as any;
      const batchStatements: any[] = [];
      const now = Date.now();

      // Clean obsolete categories
      if (Array.isArray(categories) && categories.length > 0) {
        const catIds = categories.map((c: any) => c.id);
        const placeholders = catIds.map(() => '?').join(',');
        batchStatements.push(
          env.DB.prepare(`DELETE FROM categories WHERE id NOT IN (${placeholders})`).bind(...catIds)
        );
      }

      // Batch insert categories
      for (const cat of categories) {
        batchStatements.push(
          env.DB.prepare(
            `INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, icon_name=excluded.icon_name, sort_order=excluded.sort_order, is_private=excluded.is_private`
          ).bind(cat.id, cat.name, cat.iconName || 'Folder', cat.sortOrder || 0, cat.isPrivate ? 1 : 0, now)
        );
      }

      // Batch insert bookmarks
      for (const bm of bookmarks) {
        batchStatements.push(
          env.DB.prepare(
            `INSERT INTO bookmarks (id, title, url, description, category_id, icon, is_pinned, clicks, tags, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, url=excluded.url, description=excluded.description,
             category_id=excluded.category_id, icon=excluded.icon, is_pinned=excluded.is_pinned,
             clicks=excluded.clicks, tags=excluded.tags`
          ).bind(
            bm.id,
            bm.title,
            bm.url,
            bm.description || '',
            bm.categoryId,
            bm.icon || '',
            bm.isPinned ? 1 : 0,
            bm.clicks || 0,
            JSON.stringify(bm.tags || []),
            bm.createdAt || now
          )
        );
      }

      // Batch insert settings (skip password)
      for (const [key, val] of Object.entries(settings)) {
        if (key === 'adminPassword') continue;
        batchStatements.push(
          env.DB.prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
          ).bind(key, JSON.stringify(val), now)
        );
      }

      if (batchStatements.length > 0) {
        if (typeof env.DB.batch === 'function') {
          await env.DB.batch(batchStatements);
        } else {
          for (const s of batchStatements) await s.run();
        }
      }

      return new Response(JSON.stringify({ status: 'ok', synced: true }), { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ error: 'Endpoint not found' }), { status: 404, headers: corsHeaders });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ status: 'error', error: err.message || String(err) }),
      { status: 500, headers: corsHeaders }
    );
  }
};
