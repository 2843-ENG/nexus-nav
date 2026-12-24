import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createApiRouter } from './api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp(): Promise<express.Express> {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) {
    const raw = process.env.TRUST_PROXY;
    app.set('trust proxy', /^\d+$/.test(raw) ? Number(raw) : raw === 'true' ? true : raw);
  }

  app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '10mb' }));

  // CORS（默认同源部署无需跨域；设置 CORS_ORIGIN 可放开指定来源，例如 https://nav.example.com，多个用逗号分隔）
  const corsOrigin = (process.env.CORS_ORIGIN || '').trim();
  if (corsOrigin) {
    const allowed = corsOrigin === '*' ? '*' : corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
    app.use('/api', (req, res, next) => {
      const requestOrigin = req.headers.origin;
      if (allowed === '*') {
        res.setHeader('Access-Control-Allow-Origin', '*');
      } else if (allowed.length > 0 && requestOrigin && allowed.includes(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.setHeader('Vary', 'Origin');
      }
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, HEAD');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-auth-token, If-None-Match');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  // API 路由
  app.use('/api', createApiRouter());

  // 前端：开发环境走 Vite 中间件（HMR），生产环境托管 dist 静态文件
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, '..', 'dist');
    const indexHtml = path.join(distPath, 'index.html');
    if (!fs.existsSync(indexHtml)) {
      console.warn(`[server] 未找到前端构建产物 ${indexHtml}，请先执行 npm run build`);
    }
    app.use(express.static(distPath, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res, next) => {
      if (!fs.existsSync(indexHtml)) {
        res.status(503).type('text/plain; charset=utf-8').send('前端尚未构建，请先执行 npm run build');
        return;
      }
      res.sendFile(indexHtml, (err) => (err ? next(err) : undefined));
    });
  }

  // 统一错误处理
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    let status = Number(err?.status || err?.statusCode) || 500;
    let code = typeof err?.code === 'string' ? err.code : 'INTERNAL_ERROR';
    let message = '服务器内部错误，请稍后重试';

    if (err?.type === 'entity.parse.failed') {
      status = 400;
      code = 'INVALID_JSON';
      message = '请求体不是合法的 JSON';
    } else if (err?.type === 'entity.too.large') {
      status = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = '请求体过大';
    } else if (status < 500 && err?.message) {
      message = String(err.message);
    }

    if (status >= 500) {
      console.error(`[api] 未处理异常 ${req.method} ${req.originalUrl}:`, err);
    }

    res.status(status).json({ status: 'error', code, message });
  });

  return app;
}
