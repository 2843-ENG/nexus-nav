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
      run: () => Promise<{ success: boolean; meta: any }>;
    };
    batch: (statements: any[]) => Promise<any[]>;
  };
}

export const onRequest: any = async (context: {
  request: Request;
  env: Env;
  params: { route?: string[] };
}) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, '');

  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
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

  try {
    // 1. GET /api/data - fetch all categories, bookmarks, and settings
    if (request.method === 'GET' && (path === 'data' || path === '')) {
      const [catResult, bmResult, setResult] = await Promise.all([
        env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all(),
        env.DB.prepare('SELECT * FROM bookmarks ORDER BY is_pinned DESC, clicks DESC, created_at DESC').all(),
        env.DB.prepare('SELECT * FROM settings').all(),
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

      return new Response(
        JSON.stringify({
          status: 'ok',
          isD1Bound: true,
          data: { categories, bookmarks, settings },
        }),
        { headers: corsHeaders }
      );
    }

    // 2. POST /api/bookmarks - add or update bookmark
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

    // 3. DELETE /api/bookmarks/:id
    if (request.method === 'DELETE' && path.startsWith('bookmarks/')) {
      const id = path.split('/')[1];
      await env.DB.prepare('DELETE FROM bookmarks WHERE id = ?').bind(id).run();
      return new Response(JSON.stringify({ status: 'ok', deletedId: id }), { headers: corsHeaders });
    }

    // 4. POST /api/categories - add or update category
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

    // 5. DELETE /api/categories/:id
    if (request.method === 'DELETE' && path.startsWith('categories/')) {
      const id = path.split('/')[1];
      await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
      await env.DB.prepare('DELETE FROM bookmarks WHERE category_id = ?').bind(id).run();
      return new Response(JSON.stringify({ status: 'ok', deletedId: id }), { headers: corsHeaders });
    }

    // 6. POST /api/settings - save settings
    if (request.method === 'POST' && path === 'settings') {
      const body = await request.json() as any;
      for (const [key, val] of Object.entries(body)) {
        await env.DB.prepare(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
        ).bind(key, JSON.stringify(val), Date.now()).run();
      }
      return new Response(JSON.stringify({ status: 'ok' }), { headers: corsHeaders });
    }

    // 7. POST /api/sync - full bulk sync from client to D1
    if (request.method === 'POST' && path === 'sync') {
      const { categories = [], bookmarks = [], settings = {} } = await request.json() as any;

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
