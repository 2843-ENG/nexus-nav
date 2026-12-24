# 🪟 Acrylic Glass Navigation (亚克力玻璃态云端导航起始页)

<div align="center">

![React](https://img.shields.io/badge/React-19.0-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4.0-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Pages%20%26%20D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**一款现代、通透、高颜值的亚克力磨砂玻璃（Acrylic Glassmorphism）风格个人与团队导航起始页。**  
支持高度自定义亚克力通透质感、4K 动态壁纸调节、聚合搜索引擎、分类书签置顶与管理，内置 **Cloudflare Pages + D1 Database** 边缘无服务器原生存储与离线自动同步。

[在线演示](#-演示与效果) • [核心特性](#-核心特性) • [快速上手](#-快速开始) • [Cloudflare 部署指南](#-cloudflare-pages--d1-云端部署教程) • [目录结构](#-目录结构)

</div>

---

## 🌟 项目亮点

- 🎨 **极致亚克力玻璃质感**：面板透明度、高斯模糊半径、卡片通透度、微光边框深度均可实时微调，告别千篇一律的扁平 UI。
- 🖼️ **沉浸式壁纸引擎**：预设精选 4K 自然风景、极简渐变、赛博朋克与纯色壁纸，支持自定义壁纸 URL、背景模糊与亮度调节。
- ☁️ **零服务器成本云端同步**：基于 **Cloudflare Pages Functions** 与 **Cloudflare D1 (Serverless SQLite)**，全球边缘极速响应。
- 📦 **双模自适应存储**：即便未绑定云端 D1 数据库，应用亦可无缝降级至客户端本地持久化存储（LocalStorage / 缓存），随时一键全量同步至云端。
- 🔍 **聚合搜索引擎**：集成百度、Bing、Google、GitHub、哔哩哔哩等主流引擎，一键切换、即搜即达，支持新标签页打开控制。
- 🔒 **私密分类与安全锁**：支持对敏感或私人分类一键上锁，输入独立密码后方可解锁查看，保护私人收藏与内网控制台。
- 🏷️ **丰富的书签管理能力**：支持书签置顶（Pin）、智能 Favicon 抓取、标签快速过滤（Tags）、点击量热度统计与批量导入导出。
- 📱 **全平台响应式设计**：完美适配桌面大屏、平板以及手机端，移动端提供平滑抽屉侧边栏。

---

## 📸 界面预览

```
+-----------------------------------------------------------------------------------+
|  [Logo] 亚克力导航             [ 🔍 百度 | 必应 | 谷歌 | GitHub | B站  ]    [🌓 🎨 ☁️ ⚙️]  |
+-----------------------------------------------------------------------------------+
|  [侧边栏分类]  |                                                                  |
|  ⭐ 常用推荐   |   [ 🔥 常用置顶 ]                                                 |
|  💻 开发编程   |   +----------------+  +----------------+  +----------------+      |
|  ✨ 人工智能   |   | 🐙 GitHub      |  | 💬 ChatGPT     |  | 🎨 Figma       |      |
|  🎨 设计灵感   |   | 全球开源社区   |  | 新一代 AI 助手 |  | 协作界面设计   |      |
|  💼 效率办公   |   +----------------+  +----------------+  +----------------+      |
|  ☕ 摸鱼资讯   |                                                                  |
|  🔒 私人收藏   |   [ 💻 开发编程 ]                                                 |
|               |   +----------------+  +----------------+  +----------------+      |
|  [+ 添加分类] |   | 📦 Vercel      |  | ⚡ Cloudflare  |  | 📘 TypeScript  |      |
|               |   +----------------+  +----------------+  +----------------+      |
+-----------------------------------------------------------------------------------+
```

---

## 🛠️ 技术栈

| 模块 | 技术方案 | 描述 |
| :--- | :--- | :--- |
| **前端框架** | React 19 + TypeScript | 最新稳定版 React 与强类型规范 |
| **构建工具** | Vite 6 | 极速冷启动与热重载 |
| **样式方案** | Tailwind CSS v4 | 新一代高性能 CSS 工具集，纯 CSS 亚克力滤镜 |
| **动效支持** | Motion (Framer Motion) | 丝滑弹窗、浮层与折叠过渡动画 |
| **图标库** | Lucide React | 清晰一致的高品质矢量图标 |
| **边缘计算** | Cloudflare Pages Functions | Serverless Edge API (`/functions/api/[[route]].ts`) |
| **云端数据库** | Cloudflare D1 (SQLite) | 边缘分布式轻量级数据库，免费额度充裕 |
| **自托管后端** | Node.js (Express) + MySQL 8 | `server/` 目录下的同构后端，接口与 Cloudflare 版完全兼容，见下文「Node.js + MySQL 后端」 |
| **本地容灾** | Web Storage API | 离线优先架构，无网或无 D1 配置时自动持久化 |

---

## 🚀 快速开始

### 1. 克隆代码仓库

```bash
git clone https://github.com/your-username/acrylic-glass-nav.git
cd acrylic-glass-nav
```

### 2. 安装依赖

```bash
npm install
```

### 3. 启动本地开发服务

```bash
npm run dev
```

打开浏览器访问：`http://localhost:3000`

### 4. 构建生产代码

```bash
npm run build
```

构建产物将输出在 `dist/` 目录中。

> 需要自托管、不依赖 Cloudflare？直接看下一节 **Node.js + MySQL 后端**，`npm run dev` 默认已改为由 Node.js 后端提供服务。

---

## 🐬 Node.js + MySQL 后端（自托管 / 本地运行）

仓库在 `server/` 目录内置了一套 **Node.js（Express）+ MySQL** 后端，用来替换 Cloudflare Pages Functions + D1。前端代码无需任何改动，仍然请求同源的 `/api/*`，接口路径、请求/响应结构与鉴权方式与原 Cloudflare 版本保持一致。

### 1. 配置 `.env`

```bash
cp .env.example .env
```

```dotenv
# MySQL 连接串（ssl-mode=REQUIRED：强制 TLS 加密，不校验证书）
DATABASE_URL=mysql://user:password@host:3306/database?ssl-mode=REQUIRED
# 管理员 Token 的 HMAC 签名密钥（务必改成足够长的随机字符串）
AUTH_SECRET=请替换为随机长密钥
PORT=3000
```

也支持拆分的 `MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_USER` / `MYSQL_PASSWORD` / `MYSQL_DATABASE` 变量；`ssl-mode` 支持 `DISABLED`、`PREFERRED`、`REQUIRED`、`VERIFY_CA`、`VERIFY_IDENTITY`（也可用 `DB_SSL=true/false` 覆盖）。

### 2. 初始化数据表

```bash
npm run db:init      # 可选：手动建表 + 空库写入默认数据
```

服务启动时也会自动执行 `CREATE TABLE IF NOT EXISTS`，并在空库时写入默认分类、书签与设置（`AUTO_SEED=false` 可关闭）。表结构见 [`schema.mysql.sql`](./schema.mysql.sql)。

### 3. 启动

```bash
# 开发模式：Vite 中间件（HMR）+ Node.js API，http://localhost:3000
npm run dev

# 生产模式：托管 dist 静态文件 + Node.js API（先 npm run build）
npm run build && npm run start:prod
```

### 4. 接口一览

| 方法 | 路径 | 鉴权 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/api/health` | 否 | 健康检查，探测 MySQL 连通性（保留 `isD1Bound` 字段兼容前端） |
| GET/POST | `/api/auth/login` | 否 | 管理员密码登录，返回 Token 并写入 `auth_token` Cookie（30 天 / 1 天） |
| POST | `/api/auth/logout` | 否 | 清除登录 Cookie |
| GET/POST | `/api/auth/verify` | 否 | 校验当前 Token / Cookie 是否有效 |
| POST | `/api/auth/password` | 是（或旧密码） | 首次设置 / 修改管理员密码 |
| GET | `/api/data` | 否 | 分类、书签、设置全量数据；未登录时过滤私密分类及其书签，带 ETag/304 |
| POST | `/api/bookmarks` | 是 | 新增或更新书签（支持只传部分字段，保留其余字段与 `createdAt`） |
| DELETE | `/api/bookmarks/:id`、POST `/api/bookmarks/delete` | 是 | 删除书签 |
| POST | `/api/categories` | 是 | 新增或更新分类 |
| DELETE | `/api/categories/:id`、POST `/api/categories/delete` | 是 | 删除分类，其下书签事务内迁移到排序最前的其他分类 |
| POST | `/api/settings` | 是 | 按 key 合并写入设置（`value` 以 JSON 存储，忽略 `adminPassword`） |
| POST | `/api/sync` | 是 | 事务内全量覆盖同步分类 / 书签 / 设置（数组非空时删除不在列表中的旧记录） |

鉴权 Token 放在 `Authorization: Bearer <token>`、`x-auth-token` 请求头或 `auth_token` Cookie 中均可。未设置管理员密码时进入「初始化模式」，所有写接口直接放行，与原 Cloudflare 版本行为一致。

### 5. 实现要点

- **数据库**：`mysql2/promise` 连接池（默认上限 10、开启 keepAlive），`utf8mb4` 存储中文、Emoji 与壁纸 URL；时间戳沿用毫秒 `BIGINT`，标签与设置项沿用 JSON 字符串。
- **兼容迁移**：密码散列（`sha256("nexus_salt_v1:" + 密码)`）与数据字段完全沿用原项目，D1 里的数据可通过 `POST /api/sync` 直接导入 MySQL。
- **安全**：Token 使用 HMAC-SHA256 签名并做常量时间比较；写接口统一鉴权；登录失败按 IP 限流（10 次 / 10 分钟，超限返回 429）；设置接口永不返回 `adminPassword`；生产环境通过 HTTPS 部署时建议设置 `COOKIE_SECURE=true`。
- **可靠性**：分类删除、设置写入、全量同步均在事务中完成；统一 JSON 错误响应（`INVALID_JSON` / `INVALID_PAYLOAD` / `UNAUTHORIZED` / `CATEGORY_NOT_FOUND` 等），优雅退出时关闭连接池。
- **冒烟测试**：另开一个终端执行 `node scripts/smoke-test.mjs http://localhost:3000`（覆盖 54 项断言：增删改查、鉴权、私密过滤、ETag、事务回退、限流等；测试会设置管理员密码，如需恢复“未设置密码”状态请清空 `admin_auth` 表）。

---

## ☁️ Cloudflare Pages + D1 云端部署教程

本项目深度原生适配 **Cloudflare Pages** 与 **Cloudflare D1 数据库**，完全无需自备服务器，全球 CDN 免费托管。

### 方式一：Cloudflare 仪表盘可视化部署（推荐新手）

#### 第一步：创建 Cloudflare D1 数据库
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2. 在左侧菜单进入 **Workers 和 Pages** -> **D1 SQL 数据库**。
3. 点击 **创建**，数据库名称填写 `nav-db`（或自定义名称）。
4. 进入创建好的数据库，点击 **控制台 (Console)** 标签页。
5. 打开本项目根目录下的 `schema.sql`，将其中的 SQL 代码复制并粘贴到控制台中执行，完成数据表初始化。

#### 第二步：部署 Cloudflare Pages
1. 在左侧菜单进入 **Workers 和 Pages** -> **创建应用程序** -> 选择 **Pages**。
2. 连接你的 **GitHub** 仓库并选择本项目。
3. 构建配置填写如下：
   - **框架预设**：`Vite`（或选择 `None`）
   - **构建命令**：`npm run build`
   - **构建输出目录**：`dist`
4. 点击 **保存并部署**。

#### 第三步：在 Cloudflare 网页端绑定 D1 数据库（无需修改代码）
> 💡 **重要说明**：Cloudflare Pages 如果检测到仓库根目录下存在 `wrangler.toml` 文件，会自动触发「配置即代码」保护，**锁死网页控制台中的「+ 添加」按钮**并提示：*“此项目的绑定在通过 wrangler.toml 进行管理”*。
> 为此，本项目**已彻底移除了 `wrangler.toml`**，让你可以在 Cloudflare 网页端自由点击「+ 添加」进行绑定！

1. 部署完成后，在 Cloudflare 控制台进入你的 Pages 项目，点击 **设置 (Settings)** -> **函数 (Functions)**。
2. 找到 **D1 数据库绑定 (D1 Database Bindings)**，点击 **添加绑定**：
   - **变量名称 (Variable name)**：必须填 `DB`（全大写，与 `/functions/api/[[route]].ts` 保持一致）
   - **D1 数据库**：选择你在网页端创建好的 `nav-db`
3. 绑定保存后，重新触发一次部署（或进入 Deployments 点击 Retry deployment），打开你的 Pages 域名即可直接无缝连通 Cloudflare D1！

---

### 方式二：使用 Wrangler CLI 命令行部署

#### 1. 登录 Cloudflare
```bash
npx wrangler login
```

#### 2. 创建 D1 数据库并初始化表结构
```bash
# 创建 D1 数据库
npx wrangler d1 create nav-db

# 执行 SQL 初始化数据表
npx wrangler d1 execute nav-db --file=./schema.sql --remote
```

#### 3. 在 Cloudflare 网页端绑定 D1
无需在 `wrangler.toml` 中写死数据库 ID，直接登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)：
1. 进入 **Workers 和 Pages** -> 你的 Pages 项目 -> **Settings** -> **Functions**。
2. 添加 **D1 database bindings**：变量名填写 `DB`，数据库选择刚创建的 `nav-db` 即可。

#### 4. 构建并发布到 Cloudflare Pages
```bash
npm run build
npx wrangler pages deploy dist --project-name=acrylic-glass-nav
```

---

## 🔄 数据同步与备份功能

在前端界面右上角点击 **☁️ D1 数据库图标** 即可打开云端同步面板：

1. **状态检查**：自动检测当前环境是否已连接 Cloudflare D1 边缘数据库。
2. **一键同步**：支持将本地修改的书签、分类与亚克力设置全量推送到 D1。
3. **导出 D1 SQL 脚本**：一键生成包含当前所有分类、书签和设置数据的 `INSERT` SQL 脚本，可直接在 Cloudflare 控制台回放。
4. **JSON 导入导出**：方便在不同设备间迁移数据，支持离线备份与恢复。

---

## 📁 目录结构

```text
├── functions/                     # Cloudflare Pages 边缘函数目录
│   └── api/
│       └── [[route]].ts          # D1 RESTful API 路由 (全增删改查及批量同步)
├── server/                        # Node.js + MySQL 后端（替代 Cloudflare Functions + D1）
│   ├── index.ts                   # 启动入口（加载 .env、连接 MySQL、启动 HTTP 服务）
│   ├── prod.ts                    # 生产模式入口（npm run start:prod）
│   ├── app.ts                     # Express 应用（JSON/CORS/错误处理/前端页面托管）
│   ├── api.ts                     # /api 接口实现（认证、分类、书签、设置、全量同步）
│   ├── db.ts                      # mysql2 连接池、自动建表、默认种子数据
│   ├── auth.ts                    # 密码散列、HMAC Token、Cookie 工具
│   └── init-db.ts                 # npm run db:init 入口
├── scripts/
│   └── smoke-test.mjs             # 后端接口冒烟测试脚本
├── public/                        # 静态资源目录
├── src/
│   ├── components/                # React 组件
│   │   ├── AcrylicCustomizerModal.tsx # 亚克力玻璃效果调节面板
│   │   ├── AcrylicMainBoard.tsx       # 主内容展示面板 (分类折叠、书签列表)
│   │   ├── AcrylicSidebar.tsx         # 磨砂侧边栏 (分类列表、快捷操作)
│   │   ├── AuthModal.tsx              # 私密分类密码解锁弹窗
│   │   ├── BookmarkGrid.tsx           # 书签卡片网格与置顶展示
│   │   ├── BookmarkModal.tsx          # 添加/编辑书签弹窗
│   │   ├── CategoryCardModal.tsx      # 分类视图弹窗
│   │   ├── CategoryModal.tsx          # 添加/编辑分类弹窗
│   │   ├── CloudflareD1Modal.tsx      # Cloudflare D1 连接与同步管理器
│   │   ├── IconRenderer.tsx           # Lucide 与 Favicon 动态渲染器
│   │   ├── SearchBar.tsx              # 聚合搜索引擎条
│   │   └── WallpaperModal.tsx         # 4K 壁纸切换与自定义背景面板
│   ├── data/
│   │   ├── defaultData.ts         # 默认推荐分类、书签与引擎预设
│   │   └── wallpapers.ts          # 预设高清壁纸库
│   ├── services/
│   │   └── storage.ts             # 存储层 (D1 API 与 LocalStorage 自动切换)
│   ├── types.ts                   # 全局 TypeScript 接口定义
│   ├── App.tsx                    # 主界面逻辑与状态流转
│   ├── index.css                  # Tailwind CSS 与全局玻璃模糊样式
│   └── main.tsx                   # React 入口文件
├── index.html                     # 网页 HTML 入口
├── metadata.json                  # 应用元信息
├── package.json                   # 依赖与脚本定义
├── schema.sql                     # Cloudflare D1 初始建表与种子数据
├── schema.mysql.sql               # Node.js 后端 MySQL 建表语句
├── server.ts                      # 旧入口兼容转发（实际实现位于 server/ 目录）
├── tsconfig.json                  # TypeScript 编译配置
├── vite.config.ts                 # Vite 配置文件
└── wrangler.toml                  # Cloudflare Pages & D1 配置文件
```

---

## ⚙️ 核心配置参数

在亚克力调节面板中，你可以自由定制以下视觉参数并持久化保存：

| 参数 | 取值范围 | 默认值 | 效果说明 |
| :--- | :--- | :--- | :--- |
| `opacity` | 0.20 ~ 0.95 | 0.82 | 侧边栏与主面板的底色不透明度 |
| `blur` | 4px ~ 32px | 18px | 背景高斯模糊半径 (`backdrop-blur`) |
| `cardOpacity` | 0.30 ~ 0.95 | 0.68 | 各个书签卡片的微光底色通透度 |
| `borderStrength`| 0.10 ~ 0.80 | 0.45 | 亚克力边缘反光与白色高光描边强度 |
| `backgroundBlur`| 0px ~ 20px | 0px | 壁纸本身的景深模糊度 |
| `backgroundBrightness` | 70% ~ 120% | 100% | 壁纸明暗亮度调节，优化文字阅读对比度 |
| `openInNewTab` | Boolean | `true` | 是否在新标签页打开外部网址 |
| `darkMode` | Boolean | `false` | 深色磨砂 / 浅色冰透模式切换 |

---

## 🛡️ 离线优先与安全性

- **离线就绪**：本地首次访问即缓存预设数据，即使无网络或未配置 Cloudflare D1，也能当做纯前端单页静态应用流畅运行。
- **隐私保护**：密码锁数据在本地进行验证，敏感书签可标记为私密类别，未授权用户无法直观浏览。
- **无追踪**：不收集任何用户隐私信息、无第三方遥测脚本、纯粹轻量。

---

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request 来完善这个项目！

1. Fork 本项目仓库
2. 创建你的特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交你的更改 (`git commit -m 'feat: add some amazing feature'`)
4. 推送到你的远程分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

---

## 📄 开源协议

本项目基于 [MIT 协议](LICENSE) 开源发布。你可以自由使用、修改与分发，包括商业用途。
