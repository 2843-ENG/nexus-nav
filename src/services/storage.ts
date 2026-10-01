import { Bookmark, Category, AcrylicSettings } from '../types';
import { DEFAULT_BOOKMARKS, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/defaultData';

const STORAGE_KEYS = {
  BOOKMARKS: 'acrylic_nav_bookmarks_v1',
  CATEGORIES: 'acrylic_nav_categories_v1',
  SETTINGS: 'acrylic_nav_settings_v1',
  ETAG: 'acrylic_nav_etag_v1',
  D1_STATUS: 'acrylic_nav_d1_status_v1',
};

export interface StorageData {
  categories: Category[];
  bookmarks: Bookmark[];
  settings: AcrylicSettings;
  isCloudflareD1Active: boolean;
  d1StatusMessage: string;
}

export class StorageService {
  public static isD1Connected = false;
  private static lastHealthCheckTime = 0;
  private static cachedHealthStatus = false;
  private static settingsDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private static pendingSettings: Partial<AcrylicSettings> | null = null;

  // Synchronous instant retrieval from LocalStorage for 0ms initial React state
  static getInitialLocalData(): {
    categories: Category[];
    bookmarks: Bookmark[];
    settings: AcrylicSettings;
  } {
    let categories: Category[] = [...DEFAULT_CATEGORIES];
    let bookmarks: Bookmark[] = [...DEFAULT_BOOKMARKS];
    let settings: AcrylicSettings = { ...DEFAULT_SETTINGS };

    try {
      const localCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (localCats) {
        const parsed = JSON.parse(localCats);
        if (Array.isArray(parsed) && parsed.length > 0) categories = parsed;
      }
    } catch (e) {
      console.warn('Failed to parse local categories', e);
    }

    try {
      const localBms = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (localBms) {
        const parsed = JSON.parse(localBms);
        if (Array.isArray(parsed) && parsed.length > 0) bookmarks = parsed;
      }
    } catch (e) {
      console.warn('Failed to parse local bookmarks', e);
    }

    try {
      const localSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (localSettings) {
        settings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) };
      }
    } catch (e) {
      console.warn('Failed to parse local settings', e);
    }

    return { categories, bookmarks, settings };
  }

  // Initial load: uses Cache-First + Conditional Background ETag Revalidation
  static async loadAllData(): Promise<StorageData> {
    let categories: Category[] = [];
    let bookmarks: Bookmark[] = [];
    let settings: AcrylicSettings = { ...DEFAULT_SETTINGS };
    let isCloudflareD1Active = false;
    let d1StatusMessage = '本地存储模式 (当前使用浏览器离线存储)';

    // 1. Read from localStorage first for 0ms instant display
    try {
      const localCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (localCats) categories = JSON.parse(localCats);

      const localBms = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (localBms) bookmarks = JSON.parse(localBms);

      const localSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (localSettings) settings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) };
    } catch (e) {
      console.warn('Failed to parse local cached storage', e);
    }

    // Default seeds if local storage is empty
    if (!categories || categories.length === 0) {
      categories = [...DEFAULT_CATEGORIES];
      this.saveLocalCategories(categories);
    }
    if (!bookmarks || bookmarks.length === 0) {
      bookmarks = [...DEFAULT_BOOKMARKS];
      this.saveLocalBookmarks(bookmarks);
    }

    // 2. Background conditional fetch using cached ETag to minimize D1 reads
    try {
      const cachedETag = localStorage.getItem(STORAGE_KEYS.ETAG) || '';
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (cachedETag) {
        headers['If-None-Match'] = cachedETag;
      }

      const response = await fetch('/api/data', { headers });

      if (response.status === 304) {
        // Data unchanged! 0 database reads, local cache is verified up-to-date
        isCloudflareD1Active = true;
        this.isD1Connected = true;
        d1StatusMessage = 'Cloudflare D1 数据库已连接 (本地缓存已是最新)';
      } else if (response.ok) {
        const newETag = response.headers.get('ETag');
        if (newETag) {
          localStorage.setItem(STORAGE_KEYS.ETAG, newETag);
        }

        const json = await response.json();
        if (json?.status === 'ok' && json?.data) {
          isCloudflareD1Active = true;
          this.isD1Connected = true;
          d1StatusMessage = 'Cloudflare D1 数据库已成功连接并同步！';

          if (Array.isArray(json.data.categories) && json.data.categories.length > 0) {
            categories = json.data.categories;
            this.saveLocalCategories(categories);
          }
          if (Array.isArray(json.data.bookmarks) && json.data.bookmarks.length > 0) {
            bookmarks = json.data.bookmarks;
            this.saveLocalBookmarks(bookmarks);
          }
          if (json.data.settings && Object.keys(json.data.settings).length > 0) {
            settings = { ...DEFAULT_SETTINGS, ...json.data.settings };
            this.saveLocalSettings(settings);
          }
        }
      }
    } catch {
      // Offline / local Vite mode
      isCloudflareD1Active = false;
      this.isD1Connected = false;
    }

    return {
      categories,
      bookmarks,
      settings,
      isCloudflareD1Active,
      d1StatusMessage,
    };
  }

  // Throttled health check to avoid repeated DB polling
  static async checkD1Status(): Promise<boolean> {
    const now = Date.now();
    if (now - this.lastHealthCheckTime < 30000 && this.lastHealthCheckTime > 0) {
      return this.cachedHealthStatus;
    }

    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const active = json?.isD1Bound !== false;
        this.isD1Connected = active;
        this.cachedHealthStatus = active;
        this.lastHealthCheckTime = now;
        return active;
      }
      this.cachedHealthStatus = false;
      this.lastHealthCheckTime = now;
      return false;
    } catch {
      this.cachedHealthStatus = false;
      this.lastHealthCheckTime = now;
      return false;
    }
  }

  static async getCategories(): Promise<Category[] | null> {
    try {
      const local = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return local ? JSON.parse(local) : null;
    } catch {
      return null;
    }
  }

  static async getBookmarks(): Promise<Bookmark[] | null> {
    try {
      const local = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      return local ? JSON.parse(local) : null;
    } catch {
      return null;
    }
  }

  static async getSettings(): Promise<AcrylicSettings | null> {
    try {
      const local = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return local ? JSON.parse(local) : null;
    } catch {
      return null;
    }
  }

  // Local storage helpers
  static saveLocalBookmarks(bookmarks: Bookmark[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch (e) {
      console.warn('LocalStorage bookmarks write failed', e);
    }
  }

  static saveLocalCategories(categories: Category[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch (e) {
      console.warn('LocalStorage categories write failed', e);
    }
  }

  static saveLocalSettings(settings: AcrylicSettings) {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('LocalStorage settings write failed', e);
    }
  }

  // Optimized settings saver with debounce to merge rapid slider adjustments
  static async saveSettings(settings: AcrylicSettings) {
    this.saveLocalSettings(settings);

    // Accumulate pending settings
    this.pendingSettings = { ...this.pendingSettings, ...settings };

    // Clear previous timer
    if (this.settingsDebounceTimer) {
      clearTimeout(this.settingsDebounceTimer);
    }

    // Debounce server write by 500ms
    this.settingsDebounceTimer = setTimeout(async () => {
      if (this.pendingSettings) {
        const payload = this.pendingSettings;
        this.pendingSettings = null;
        await this.syncSettings(payload as AcrylicSettings);
        if (payload.adminPassword) {
          await this.syncAdminPassword(payload.adminPassword);
        }
      }
    }, 500);
  }

  // Immediate single category sync
  static async syncCategory(category: Category) {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(category),
      });
      if (res.ok) {
        this.isD1Connected = true;
      }
    } catch (e) {
      console.warn('D1 category sync failed', e);
    }
  }

  // Immediate single category delete
  static async deleteD1Category(id: string) {
    try {
      const res = await fetch(`/api/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
      const fallbackRes = await fetch('/api/categories/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (fallbackRes.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('D1 category delete failed', e);
    }
    return false;
  }

  // Immediate single bookmark sync
  static async syncBookmark(bookmark: Bookmark) {
    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookmark),
      });
      if (res.ok) {
        this.isD1Connected = true;
      }
    } catch (e) {
      console.warn('D1 bookmark sync failed', e);
    }
  }

  // Immediate single bookmark delete
  static async deleteD1Bookmark(id: string) {
    try {
      const res = await fetch(`/api/bookmarks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
      const fallbackRes = await fetch('/api/bookmarks/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (fallbackRes.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('D1 bookmark delete failed', e);
    }
    return false;
  }

  // Sync settings payload
  static async syncSettings(settings: AcrylicSettings) {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
    } catch (e) {
      console.warn('D1 settings sync failed', e);
    }
  }

  // Sync admin password
  static async syncAdminPassword(password: string): Promise<boolean> {
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      return res.ok;
    } catch (e) {
      console.warn('Failed to sync admin password to D1', e);
      return false;
    }
  }

  // Bulk Sync to D1 using atomic batching (single network request & atomic batch write)
  static async bulkSyncToD1(
    categories: Category[],
    bookmarks: Bookmark[],
    settings: AcrylicSettings
  ): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories, bookmarks, settings }),
      });
      const data = await res.json();
      if (res.ok && data.status === 'ok') {
        this.isD1Connected = true;
        return { success: true, message: '数据已全部成功批量写入 Cloudflare D1 数据库！' };
      }
      return {
        success: false,
        message: data.message || '连接 Cloudflare D1 失败，请确认 Pages 环境变量已绑定 D1 数据库 (名称: DB)',
      };
    } catch {
      return {
        success: false,
        message: '无法连接到 /api/sync，当前处于本地开发或离线环境。部署到 Cloudflare Pages 并绑定 D1 后即可直接连接！',
      };
    }
  }

  // Generate D1 Migration SQL script with current data
  static generateD1Sql(categories: Category[], bookmarks: Bookmark[], settings: AcrylicSettings): string {
    const lines: string[] = [
      '-- Cloudflare D1 完整建表与数据导入脚本',
      '-- 可在 Cloudflare 控制台 D1 > Console 直接粘贴执行',
      '',
      'CREATE TABLE IF NOT EXISTS categories (',
      '  id TEXT PRIMARY KEY,',
      '  name TEXT NOT NULL,',
      '  icon_name TEXT DEFAULT \'Folder\',',
      '  sort_order INTEGER DEFAULT 0,',
      '  is_private INTEGER DEFAULT 0,',
      '  created_at INTEGER NOT NULL',
      ');',
      '',
      'CREATE TABLE IF NOT EXISTS bookmarks (',
      '  id TEXT PRIMARY KEY,',
      '  title TEXT NOT NULL,',
      '  url TEXT NOT NULL,',
      '  description TEXT DEFAULT \'\',',
      '  category_id TEXT NOT NULL,',
      '  icon TEXT DEFAULT \'\',',
      '  is_pinned INTEGER DEFAULT 0,',
      '  clicks INTEGER DEFAULT 0,',
      '  tags TEXT DEFAULT \'[]\',',
      '  created_at INTEGER NOT NULL',
      ');',
      '',
      'CREATE TABLE IF NOT EXISTS settings (',
      '  key TEXT PRIMARY KEY,',
      '  value TEXT NOT NULL,',
      '  updated_at INTEGER NOT NULL',
      ');',
      '',
      'CREATE TABLE IF NOT EXISTS admin_auth (',
      '  id TEXT PRIMARY KEY,',
      '  password_hash TEXT NOT NULL,',
      '  hint TEXT DEFAULT \'\',',
      '  created_at INTEGER NOT NULL,',
      '  updated_at INTEGER NOT NULL',
      ');',
      '',
      '-- 清理历史并批量写入当前数据',
      'DELETE FROM categories;',
      'DELETE FROM bookmarks;',
      'DELETE FROM settings;',
      'DELETE FROM admin_auth;',
      '',
    ];

    // Categories
    for (const cat of categories) {
      const name = cat.name.replace(/'/g, "''");
      const icon = (cat.iconName || 'Folder').replace(/'/g, "''");
      const isPriv = cat.isPrivate ? 1 : 0;
      lines.push(
        `INSERT INTO categories (id, name, icon_name, sort_order, is_private, created_at) VALUES ('${cat.id}', '${name}', '${icon}', ${cat.sortOrder}, ${isPriv}, ${Date.now()});`
      );
    }
    lines.push('');

    // Bookmarks
    for (const bm of bookmarks) {
      const title = bm.title.replace(/'/g, "''");
      const url = bm.url.replace(/'/g, "''");
      const desc = (bm.description || '').replace(/'/g, "''");
      const icon = (bm.icon || '').replace(/'/g, "''");
      const tags = JSON.stringify(bm.tags || []).replace(/'/g, "''");
      lines.push(
        `INSERT INTO bookmarks (id, title, url, description, category_id, icon, is_pinned, clicks, tags, created_at) VALUES ('${bm.id}', '${title}', '${url}', '${desc}', '${bm.categoryId}', '${icon}', ${bm.isPinned ? 1 : 0}, ${bm.clicks || 0}, '${tags}', ${bm.createdAt || Date.now()});`
      );
    }
    lines.push('');

    // Settings
    for (const [key, val] of Object.entries(settings)) {
      const valStr = JSON.stringify(val).replace(/'/g, "''");
      lines.push(
        `INSERT INTO settings (key, value, updated_at) VALUES ('${key}', '${valStr}', ${Date.now()});`
      );
    }

    // Admin password
    if (settings.adminPassword) {
      const pwd = settings.adminPassword.replace(/'/g, "''");
      lines.push('');
      lines.push(`INSERT INTO admin_auth (id, password_hash, hint, created_at, updated_at) VALUES ('admin', '${pwd}', '', ${Date.now()}, ${Date.now()});`);
    }

    return lines.join('\n');
  }

  // Restore all defaults
  static async restoreDefaultData(): Promise<{ categories: Category[]; bookmarks: Bookmark[]; settings: AcrylicSettings }> {
    const categories = [...DEFAULT_CATEGORIES];
    const bookmarks = [...DEFAULT_BOOKMARKS];
    const settings = { ...DEFAULT_SETTINGS };
    this.saveLocalCategories(categories);
    this.saveLocalBookmarks(bookmarks);
    this.saveLocalSettings(settings);
    if (this.isD1Connected) {
      await this.bulkSyncToD1(categories, bookmarks, settings);
    }
    return { categories, bookmarks, settings };
  }

  // Export JSON backup
  static exportJson(categories: Category[], bookmarks: Bookmark[], settings: AcrylicSettings): string {
    return JSON.stringify(
      {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        categories,
        bookmarks,
        settings,
      },
      null,
      2
    );
  }
}
