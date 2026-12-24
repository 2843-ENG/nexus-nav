// 生产模式入口：先托管 dist 静态文件（需先执行 npm run build），再启动 Node.js + MySQL 后端
// 跨平台（Windows / macOS / Linux）可用，等价于 NODE_ENV=production tsx server/index.ts
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
await import('./index.ts');
