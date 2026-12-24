import dotenv from 'dotenv';
import { initDatabase, closePool } from './db.ts';

dotenv.config({ quiet: true });

initDatabase()
  .then(async () => {
    console.log('[db] 数据表初始化完成');
    await closePool();
  })
  .catch(async (err: any) => {
    console.error('[db] 初始化失败:', err?.message || err);
    await closePool().catch(() => undefined);
    process.exit(1);
  });
