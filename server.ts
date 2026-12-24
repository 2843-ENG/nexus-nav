// 兼容旧入口：原 server.ts（内存 / data/store.json 存储、Cloudflare 风格）已替换为
// Node.js + MySQL 后端，实现在 ./server/ 目录下：
//   server/index.ts   启动入口（加载 .env、连接 MySQL、启动 HTTP 服务）
//   server/app.ts     Express 应用（/api 路由 + 前端页面托管）
//   server/api.ts     /api 接口（分类、书签、设置、认证、全量同步）
//   server/db.ts      mysql2 连接池、建表与种子数据
//   server/auth.ts    密码散列、HMAC Token、Cookie 工具
import './server/index.ts';
