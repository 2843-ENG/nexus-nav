import dotenv from 'dotenv';
import { createApp } from './app.ts';
import { initDatabase, closePool } from './db.ts';
import { isUsingDefaultSecret } from './auth.ts';

dotenv.config({ quiet: true });

async function main(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;

  // 1) 连接 MySQL，自动建表并在空库时写入默认数据
  await initDatabase();

  if (isUsingDefaultSecret()) {
    console.warn('[auth] 未设置 AUTH_SECRET，当前使用内置默认密钥签名 Token；生产环境请在 .env 中配置随机长密钥');
  }

  // 2) 启动 HTTP 服务（/api 接口 + 前端页面）
  const app = await createApp();
  const server = app.listen(port, '0.0.0.0', () => {
    const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
    console.log(`[server] 轻阅导航 Node.js 后端已启动：http://localhost:${port}（${mode}）`);
  });

  server.on('error', (err: any) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(`[server] 端口 ${port} 已被占用，请设置其他 PORT 后重试`);
    } else {
      console.error('[server] HTTP 服务异常:', err);
    }
    process.exit(1);
  });

  // 3) 优雅退出
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[server] 收到 ${signal}，正在关闭服务...`);
    server.close(() => {
      closePool()
        .catch(() => undefined)
        .finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: any) => {
  console.error('[server] 启动失败:', err?.message || err);
  process.exit(1);
});
