import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { DEFAULT_CATEGORIES, DEFAULT_BOOKMARKS, DEFAULT_SETTINGS } from './src/data/defaultData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '10mb' }));

  // In-memory data store with default seed
  let categories = [...DEFAULT_CATEGORIES];
  let bookmarks = [...DEFAULT_BOOKMARKS];
  let settings: Record<string, any> = { ...DEFAULT_SETTINGS };
  let adminPassword = '';
  let version = 1;

  const getETag = () => {
    const hash = crypto.createHash('md5').update(`${version}-${categories.length}-${bookmarks.length}`).digest('hex');
    return `W/"${hash}"`;
  };

  // API Routes
  const apiRouter = express.Router();

  // Health check
  apiRouter.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ status: 'ok', isD1Bound: true });
  });

  // GET /api/data with ETag / 304 conditional request support
  apiRouter.get(['/data', '/'], (req, res) => {
    const etag = getETag();
    const ifNoneMatch = req.headers['if-none-match'];

    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=600');

    if (ifNoneMatch && ifNoneMatch === etag) {
      res.status(304).end();
      return;
    }

    res.json({
      status: 'ok',
      isD1Bound: true,
      data: {
        categories,
        bookmarks,
        settings,
        hasAdminPassword: Boolean(adminPassword || settings.adminPassword),
      },
    });
  });

  // POST /api/auth/password
  apiRouter.post('/auth/password', (req, res) => {
    const { password = '' } = req.body || {};
    adminPassword = String(password);
    settings.adminPassword = adminPassword;
    version++;
    res.json({ status: 'ok', message: '密码已成功保存' });
  });

  // POST /api/bookmarks
  apiRouter.post('/bookmarks', (req, res) => {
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
    res.json({ status: 'ok', id: bookmark.id });
  });

  // DELETE /api/bookmarks/:id OR POST /api/bookmarks/delete
  const deleteBookmarkHandler = (id: string, res: express.Response) => {
    if (!id) {
      res.status(400).json({ status: 'error', message: 'Missing bookmark ID' });
      return;
    }
    bookmarks = bookmarks.filter((b) => b.id !== id);
    version++;
    res.json({ status: 'ok', deletedId: id });
  };

  apiRouter.delete('/bookmarks/:id', (req, res) => {
    deleteBookmarkHandler(req.params.id, res);
  });

  apiRouter.post('/bookmarks/delete', (req, res) => {
    const id = req.body?.id || (req.query?.id as string);
    deleteBookmarkHandler(id, res);
  });

  // POST /api/categories
  apiRouter.post('/categories', (req, res) => {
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
    res.json({ status: 'ok', id: category.id });
  });

  // DELETE /api/categories/:id OR POST /api/categories/delete
  const deleteCategoryHandler = (id: string, res: express.Response) => {
    if (!id) {
      res.status(400).json({ status: 'error', message: 'Missing category ID' });
      return;
    }
    categories = categories.filter((c) => c.id !== id);
    const fallbackId = categories[0]?.id || 'fav';
    bookmarks = bookmarks.map((b) => (b.categoryId === id ? { ...b, categoryId: fallbackId } : b));
    version++;
    res.json({ status: 'ok', deletedId: id });
  };

  apiRouter.delete('/categories/:id', (req, res) => {
    deleteCategoryHandler(req.params.id, res);
  });

  apiRouter.post('/categories/delete', (req, res) => {
    const id = req.body?.id || (req.query?.id as string);
    deleteCategoryHandler(id, res);
  });

  // POST /api/settings
  apiRouter.post('/settings', (req, res) => {
    const body = req.body || {};
    settings = { ...settings, ...body };
    if (body.adminPassword) {
      adminPassword = body.adminPassword;
    }
    version++;
    res.json({ status: 'ok' });
  });

  // POST /api/sync
  apiRouter.post('/sync', (req, res) => {
    const { categories: newCats, bookmarks: newBms, settings: newSettings } = req.body || {};
    if (Array.isArray(newCats)) categories = newCats;
    if (Array.isArray(newBms)) bookmarks = newBms;
    if (newSettings && typeof newSettings === 'object') {
      settings = { ...settings, ...newSettings };
      if (newSettings.adminPassword) {
        adminPassword = newSettings.adminPassword;
      }
    }
    version++;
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
