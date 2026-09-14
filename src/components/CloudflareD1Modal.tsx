import React, { useState } from 'react';
import { Bookmark, Category, AcrylicSettings } from '../types';
import { StorageService } from '../services/storage';
import { 
  Cloud, 
  Database, 
  Copy, 
  Check, 
  Download, 
  Upload, 
  RefreshCw, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle,
  Terminal,
  FileCode,
  X,
  ServerOff
} from 'lucide-react';

interface CloudflareD1ModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  bookmarks: Bookmark[];
  settings: AcrylicSettings;
  isD1Connected: boolean;
  d1StatusMessage: string;
  onDataImported: (data: { categories: Category[]; bookmarks: Bookmark[]; settings: AcrylicSettings }) => void;
  onRecheckConnection: () => Promise<void>;
}

export const CloudflareD1Modal: React.FC<CloudflareD1ModalProps> = ({
  isOpen,
  onClose,
  categories,
  bookmarks,
  settings,
  isD1Connected,
  d1StatusMessage,
  onDataImported,
  onRecheckConnection,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'status' | 'guide' | 'export'>('status');

  if (!isOpen) return null;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const result = await StorageService.bulkSyncToD1(categories, bookmarks, settings);
      setSyncFeedback(result.message);
      await onRecheckConnection();
    } catch {
      setSyncFeedback('同步失败，请检查网络或后端配置');
    } finally {
      setIsSyncing(false);
    }
  };

  // Download D1 SQL Insert Script
  const handleDownloadD1Sql = () => {
    const sql = StorageService.generateD1Sql(categories, bookmarks, settings);
    const blob = new Blob([sql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudflare-d1-nav-${new Date().toISOString().slice(0, 10)}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download JSON backup
  const handleDownloadJson = () => {
    const json = StorageService.exportJson(categories, bookmarks, settings);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `naviglass-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON backup
  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.categories && parsed.bookmarks) {
          onDataImported({
            categories: parsed.categories,
            bookmarks: parsed.bookmarks,
            settings: parsed.settings || settings,
          });
          setSyncFeedback('备份数据导入成功！');
        } else {
          alert('文件格式不正确，缺少 categories 或 bookmarks 字段');
        }
      } catch {
        alert('解析 JSON 备份失败，请检查文件是否损坏');
      }
    };
    reader.readAsText(file);
  };

  const wranglerTomlSnippet = `name = "acrylic-glass-nav"
pages_build_output_dir = "./dist"
compatibility_date = "2024-09-01"

[[d1_databases]]
binding = "DB"
database_name = "nav-db"
database_id = "填写在Cloudflare控制台创建的D1数据库ID"`;

  const schemaSqlSnippet = `-- 在 Cloudflare 控制台 D1 > Console 直接粘贴执行
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon_name TEXT DEFAULT 'Folder',
  sort_order INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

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

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 4. 管理员密码与鉴权表 (持久化存储管理密码)
CREATE TABLE IF NOT EXISTS admin_auth (
  id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  hint TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);`;

  const isDark = !!settings.darkMode;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl rounded-3xl p-4 sm:p-6 relative shadow-2xl transition-all max-h-[90vh] flex flex-col"
        style={{
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(24px)',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)' : '0 25px 50px -12px rgba(15, 23, 42, 0.15)',
        }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-500/10 text-orange-600'
            }`}>
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                Cloudflare Pages & D1 部署支持
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                零服务器纯边缘部署，D1 数据库持久化存储
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className={`flex items-center gap-1.5 my-3.5 p-1 rounded-xl border shrink-0 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200/60'
        }`}>
          <button
            onClick={() => setActiveTab('status')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'status'
                ? isDark
                  ? 'bg-slate-800 text-orange-400 shadow-xs'
                  : 'bg-white text-orange-700 shadow-xs'
                : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            存储状态 & 同步
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'guide'
                ? isDark
                  ? 'bg-slate-800 text-orange-400 shadow-xs'
                  : 'bg-white text-orange-700 shadow-xs'
                : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            零服务器部署指南
          </button>
          <button
            onClick={() => setActiveTab('export')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'export'
                ? isDark
                  ? 'bg-slate-800 text-orange-400 shadow-xs'
                  : 'bg-white text-orange-700 shadow-xs'
                : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            SQL / JSON 数据备份
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-300/40">
          {activeTab === 'status' && (
            <div className="space-y-4 py-1">
              {/* Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                  isD1Connected
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900'
                }`}
              >
                {isD1Connected ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ServerOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-bold mb-0.5">
                    {isD1Connected
                      ? 'Cloudflare D1 边缘数据库已连接'
                      : '当前处于本地持久化开发模式 (Ready for Cloudflare)'}
                  </div>
                  <div className="text-xs opacity-90 leading-relaxed">
                    {d1StatusMessage}
                  </div>
                  {!isD1Connected && (
                    <div className="text-[11px] text-amber-800/80 mt-1.5">
                      项目已内置 Cloudflare Pages Functions 与 D1 接口；当前在浏览器本地实时持久化保存全部网址与个性化透明度配置，部署至 Cloudflare Pages 并绑定 D1 后将全自动无缝云端存储。
                    </div>
                  )}
                </div>
              </div>

              {/* Data Summary Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-xs text-slate-500 font-medium">分类数量</div>
                  <div className="text-lg font-black text-slate-800 font-mono mt-0.5">
                    {categories.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-xs text-slate-500 font-medium">网址收藏总量</div>
                  <div className="text-lg font-black text-slate-800 font-mono mt-0.5">
                    {bookmarks.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-xs text-slate-500 font-medium">背板透明度</div>
                  <div className="text-lg font-black text-slate-800 font-mono mt-0.5">
                    {Math.round(settings.opacity * 100)}%
                  </div>
                </div>
              </div>

              {/* Sync Actions */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">全量同步至 Cloudflare D1</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      将本地全部最新分类、网址及亚克力设置一键推送到绑定的 Cloudflare D1
                    </p>
                  </div>
                  <button
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? '同步中...' : '测试并同步'}</span>
                  </button>
                </div>

                {syncFeedback && (
                  <div className="text-xs p-2.5 rounded-xl bg-slate-100 font-medium text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                    {syncFeedback}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-4 py-1 text-xs leading-relaxed text-slate-700">
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900">
                <strong>无服务器优势：</strong> Cloudflare Pages 具有完全免费的托管空间，配合 Cloudflare D1 (基于 SQLite 的边缘分布式数据库)，无需买服务器、无需买云数据库，每月有免费百万次读取与几十万次写入额度！
              </div>

              {/* Step 1 */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2 font-bold text-slate-800 mb-1">
                  <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] flex items-center justify-center">1</span>
                  创建 Cloudflare D1 数据库
                </div>
                <p className="text-slate-600 mb-2">
                  在项目根目录运行命令行，或者在 Cloudflare 仪表盘「Storage &amp; Databases &rarr; D1」点击 Create：
                </p>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px]">
                  <span>npx wrangler d1 create nav-db</span>
                  <button
                    onClick={() => handleCopy('cmd1', 'npx wrangler d1 create nav-db')}
                    className="text-slate-400 hover:text-white cursor-pointer ml-2"
                  >
                    {copiedKey === 'cmd1' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Step 2 */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2 font-bold text-slate-800 mb-1">
                  <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] flex items-center justify-center">2</span>
                  初始化数据库结构 (schema.sql)
                </div>
                <p className="text-slate-600 mb-2">
                  可以直接在 Cloudflare 仪表盘 D1 的「Console」控制台粘贴下方的建表语句执行：
                </p>
                <div className="relative">
                  <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[10px] overflow-x-auto max-h-36">
                    {schemaSqlSnippet}
                  </pre>
                  <button
                    onClick={() => handleCopy('schema', schemaSqlSnippet)}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                  >
                    {copiedKey === 'schema' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Step 3 */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2 font-bold text-slate-800 mb-1">
                  <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] flex items-center justify-center">3</span>
                  在 Cloudflare 网页端绑定 D1（无需修改任何配置文件）
                </div>
                <p className="text-slate-600">
                  在 Cloudflare 网页控制台打开你的 Pages 项目，进入「Settings (设置)」→「Functions (函数)」→「D1 database bindings」，添加一个绑定：
                </p>
                <ul className="list-disc pl-5 mt-1 space-y-0.5 text-slate-600">
                  <li><strong>Variable name (变量名)</strong>：填 <code className="bg-slate-200 px-1 py-0.5 rounded text-orange-700">DB</code>（全大写）</li>
                  <li><strong>D1 Database</strong>：选择你在控制台创建的数据库名称（如 <code className="bg-slate-200 px-1 py-0.5 rounded text-orange-700">nav-db</code>）</li>
                </ul>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  绑定完成后，Cloudflare 边缘运行时会自动将数据库句柄注入接口。
                </p>
                <div className="mt-2 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-800 flex items-start gap-1.5">
                  <span className="shrink-0 font-bold">💡 提示：</span>
                  <span>
                    如果代码仓库中存在 <code>wrangler.toml</code>，Cloudflare 会自动锁定网页端并提示“此项目的绑定在通过 wrangler.toml 进行管理”。本项目已彻底移除 <code>wrangler.toml</code>，部署后 Cloudflare 网页端的“+ 添加”绑定按钮即可正常点击！
                  </span>
                </div>
              </div>

              {/* Step 4 */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2 font-bold text-slate-800 mb-1">
                  <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] flex items-center justify-center">4</span>
                  部署至 Cloudflare Pages
                </div>
                <p className="text-slate-600 mb-1">
                  只需将代码推送到 GitHub，Cloudflare Pages 会自动运行构建；或者使用命令行部署：
                </p>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px]">
                  <span>npm run build && npx wrangler pages deploy dist</span>
                  <button
                    onClick={() => handleCopy('deploy', 'npm run build && npx wrangler pages deploy dist')}
                    className="text-slate-400 hover:text-white cursor-pointer ml-2"
                  >
                    {copiedKey === 'deploy' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4 py-1">
              {/* Export D1 SQL */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">导出当前全部数据的 D1 SQL 脚本</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    自动生成包含全部书签与设置的 INSERT 语句，可在 Cloudflare D1 控制台直接导入
                  </p>
                </div>
                <button
                  onClick={handleDownloadD1Sql}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载 .sql 文件</span>
                </button>
              </div>

              {/* Export JSON Backup */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">下载 JSON 全量数据备份</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    导出完整的独立数据文件，可在任何设备导入还原
                  </p>
                </div>
                <button
                  onClick={handleDownloadJson}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载 JSON</span>
                </button>
              </div>

              {/* Import JSON Backup */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">从 JSON 备份文件恢复数据</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    上传以往导出的 JSON 备份文件快速覆写或恢复
                  </p>
                </div>
                <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>选择 JSON 文件</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportJsonFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-200/60 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-md shadow-slate-800/20 active:scale-95 transition-all cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
