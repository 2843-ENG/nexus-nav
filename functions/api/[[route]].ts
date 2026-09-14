// Cloudflare Pages Function for D1 Database Integration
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
}

// Auto-initialize tables so an empty D1 database never throws 500
async function ensureTables(db: any) {
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        icon_name TEXT DEFAULT 'Folder',
        sort_order INTEGER DEFAULT 0,
        is_private INTEGER DEFAULT 0,
        created_at INTEGER NOT NULL
      );
    `).run();

    await db.prepare(`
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
    `).run();

    await db.prepare(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `).run();

    await db.prepare(`
      CREATE TABLE IF NOT EXISTS admin_auth (
        id TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        hint TEXT DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `).run();

    // Check if categories table is empty, if so seed defaults
    const catCount = await db.prepare('SELECT COUNT(*) as count FROM categories').first();
    if (!catCount || Number(catCount.count) === 0) {
      await db.prepare(`
        INSERT OR IGNORE INTO categories (id, name, icon_name, sort_order, created_at) VALUES 
        ('fav', '常用推荐', 'Star', 1, 1700000000),
        ('dev', '开发编程', 'Code2', 2, 1700000001),
        ('ai', '人工智能', 'Sparkles', 3, 1700000002),
        ('design', '设计灵感', 'Palette', 4, 1700000003),
        ('office', '效率办公', 'Briefcase', 5, 1700000004),
        ('media', '摸鱼资讯', 'Coffee', 6, 1700000005);
      `).run();
    }
  } catch (initErr) {
    console.warn('Auto ensureTables error (may already exist):', initErr);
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

  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, HEAD',
    'Access-Control-Allow-Headers': 'Content-Type',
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
        message: 'Cloudflare D1 binding "DB" not found in Pages environment. Please bind a D1 database named DB in Pages Settings -> Functions.',
        isD1Bound: false,
      }),
      { status: 503, headers: corsHeaders }
    );
  }

  // Health check
  if (path === 'health' || (request.method === 'HEAD' && (path === 'data' || path === ''))) {
    return new Response(JSON.stringify({ status: 'ok', isD1Bound: true }), { headers: corsHeaders });
  }

  try {
    // Automatically ensure tables exist on first run
    await ensureTables(env.DB);

    // 1. GET /api/data - fetch all categories, bookmarks, settings, and admin auth
    if (request.method === 'GET' && (path === 'data' || path === '')) {
      const [catResult, bmResult, setResult, authResult] = await Promise.all([
        env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all(),
        env.DB.prepare('SELECT * FROM bookmarks ORDER BY is_pinned DESC, clicks DESC, created_at DESC').all(),
        env.DB.prepare('SELECT * FROM settings').all(),
        env.DB.prepare('SELECT password_hash FROM admin_auth WHERE id = "admin"').first().catch(() => null),
      ]);

      const categories = (catResult.results || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        iconName: c.icon_name || 'Folder',
        sortOrder: Number(c.sort_order || 0),
        isPrivate: Boolean(c.is_private),
      }));

      const bookmarks = (bmResult.results || []).map((b: any) => ({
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

      const settings: Record<string, any> = {};
      (setResult.results || []).forEach((s: any) => {
        try {
          settings[s.key] = JSON.parse(s.value);
        } catch {
          settings[s.key] = s.value;
        }
      });

      // If admin password is in admin_auth table, ensure settings has it
      if (authResult?.password_hash) {
        settings.adminPassword = authResult.password_hash;
      }

      return new Response(
        JSON.stringify({
          status: 'ok',
          isD1Bound: true,
          data: {
            categories,
            bookmarks,
            settings,
            hasAdminPassword: Boolean(settings.adminPassword),
          },
        }),
        { headers: corsHeaders }
      );
    }

    // 2. POST /api/auth/password - save/change admin password in admin_auth table
    if (request.method === 'POST' && path === 'auth/password') {
      const body = await request.json() as any;
      const { password = '' } = body;

      const now = Date.now();
      await env.DB.prepare(
        `INSERT INTO admin_auth (id, password_hash, updated_at, created_at)
         VALUES ('admin', ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash, updated_at=excluded.updated_at`
      ).bind(password, now, now).run();

      // Also persist to settings table for redundancy
      await env.DB.prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES ('adminPassword', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
      ).bind(JSON.stringify(password), now).run();

      return new Response(JSON.stringify({ status: 'ok', message: '密码已成功保存到 D1 admin_auth 表' }), { headers: corsHeaders });
    }

    // 3. POST /api/bookmarks - add or update bookmark
    if (request.method === 'POST' && path === 'bookmarks') {
      const body = await request.json() as any;
      const { id, title, url: bmUrl, description = '', categoryId, icon = '', isPinned = false, clicks = 0, tags = [] } = body;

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

    // 4. DELETE /api/bookmarks/:id OR POST /api/bookmarks/delete
    if (
      (request.method === 'DELETE' && (path === 'bookmarks' || path.startsWith('bookmarks/'))) ||
      (request.method === 'POST' && path === 'bookmarks/delete')
    ) {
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

    // 5. POST /api/categories - add or update category
    if (request.method === 'POST' && path === 'categories') {
      const body = await request.json() as any;
      const { id, name, iconName = 'Folder', sortOrder = 0, isPrivate = false } = body;

      await env.DB.prepare(
        `INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
         name=excluded.name, icon_name=excluded.icon_name, sort_order=excluded.sort_order, is_private=excluded.is_private`
      ).bind(id, name, iconName, sortOrder, isPrivate ? 1 : 0, Date.now()).run();

      return new Response(JSON.stringify({ status: 'ok', id }), { headers: corsHeaders });
    }

    // 6. DELETE /api/categories/:id OR POST /api/categories/delete
    if (
      (request.method === 'DELETE' && (path === 'categories' || path.startsWith('categories/'))) ||
      (request.method === 'POST' && path === 'categories/delete')
    ) {
      let id = '';
      if (path.startsWith('categories/')) {
        id = decodeURIComponent(path.slice('categories/'.length).trim());
      } else {
        const body = (await request.json().catch(() => ({}))) as any;
        id = body?.id || url.searchParams.get('id') || '';
      }

      if (id) {
        // Reassign bookmarks in this category to first remaining category so they are preserved
        try {
          const firstCat = await env.DB.prepare('SELECT id FROM categories WHERE id != ? ORDER BY sort_order ASC LIMIT 1').bind(id).first();
          const fallbackId = firstCat?.id ? String(firstCat.id) : 'fav';
          await env.DB.prepare('UPDATE bookmarks SET category_id = ? WHERE category_id = ?').bind(fallbackId, id).run();
        } catch (err) {
          console.warn('Could not reassign bookmarks:', err);
        }
        await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
      }
      return new Response(JSON.stringify({ status: 'ok', deletedId: id }), { headers: corsHeaders });
    }

    // 7. POST /api/settings - save settings
    if (request.method === 'POST' && path === 'settings') {
      const body = await request.json() as any;
      for (const [key, val] of Object.entries(body)) {
        await env.DB.prepare(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
        ).bind(key, JSON.stringify(val), Date.now()).run();

        if (key === 'adminPassword' && typeof val === 'string' && val.length > 0) {
          const now = Date.now();
          await env.DB.prepare(
            `INSERT INTO admin_auth (id, password_hash, updated_at, created_at)
             VALUES ('admin', ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash, updated_at=excluded.updated_at`
          ).bind(val, now, now).run();
        }
      }
      return new Response(JSON.stringify({ status: 'ok' }), { headers: corsHeaders });
    }

    // 8. POST /api/sync - full bulk sync from client to D1
    if (request.method === 'POST' && path === 'sync') {
      const { categories = [], bookmarks = [], settings = {} } = await request.json() as any;

      // Delete categories that no longer exist in client
      if (Array.isArray(categories) && categories.length > 0) {
        try {
          const catIds = categories.map((c: any) => c.id);
          const placeholders = catIds.map(() => '?').join(',');
          await env.DB.prepare(`DELETE FROM categories WHERE id NOT IN (${placeholders})`).bind(...catIds).run();
        } catch (catDeleteErr) {
          console.warn('Category cleanup during sync:', catDeleteErr);
        }
      }

      // Batch insert categories
      for (const cat of categories) {
        await env.DB.prepare(
          `INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name=excluded.name, icon_name=excluded.icon_name, sort_order=excluded.sort_order, is_private=excluded.is_private`
        ).bind(cat.id, cat.name, cat.iconName || 'Folder', cat.sortOrder || 0, cat.isPrivate ? 1 : 0, Date.now()).run();
      }

      // Batch insert bookmarks
      for (const bm of bookmarks) {
        await env.DB.prepare(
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
          bm.createdAt || Date.now()
        ).run();
      }

      // Batch insert settings
      for (const [key, val] of Object.entries(settings)) {
        await env.DB.prepare(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
        ).bind(key, JSON.stringify(val), Date.now()).run();

        // If settings has adminPassword, save to admin_auth table
        if (key === 'adminPassword' && typeof val === 'string' && val.length > 0) {
          const now = Date.now();
          await env.DB.prepare(
            `INSERT INTO admin_auth (id, password_hash, updated_at, created_at)
             VALUES ('admin', ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash, updated_at=excluded.updated_at`
          ).bind(val, now, now).run();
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
