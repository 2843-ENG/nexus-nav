import { Bookmark, Category, AcrylicSettings } from '../types';
import { DEFAULT_BOOKMARKS, DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/defaultData';

const STORAGE_KEYS = {
  BOOKMARKS: 'acrylic_nav_bookmarks_v1',
  CATEGORIES: 'acrylic_nav_categories_v1',
  SETTINGS: 'acrylic_nav_settings_v1',
  ETAG: 'acrylic_nav_etag_v1',
  D1_STATUS: 'acrylic_nav_d1_status_v1',
  AUTH_TOKEN: 'acrylic_nav_auth_token_v1',
  HAS_ADMIN_PASSWORD: 'acrylic_nav_has_admin_pwd_v1',
};

export interface StorageData {
  categories: Category[];
  bookmarks: Bookmark[];
  settings: AcrylicSettings;
  isCloudflareD1Active: boolean;
  d1StatusMessage: string;
  isAuthenticated: boolean;
  hasAdminPassword: boolean;
}

export class StorageService {
  public static isD1Connected = false;
  private static lastHealthCheckTime = 0;
  private static cachedHealthStatus = false;
  private static settingsDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private static pendingSettings: Partial<AcrylicSettings> | null = null;

  // Token & Cookie Management
  static getAuthToken(): string | null {
    try {
      const localToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (localToken && localToken.trim()) {
        return localToken.trim();
      }
    } catch {
      // localStorage may fail in restricted sandbox
    }

    // Fallback: check document.cookie for auth_token
    try {
      if (typeof document !== 'undefined' && document.cookie) {
        const match = document.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/);
        if (match && match[1]) {
          const cookieToken = decodeURIComponent(match[1].trim());
          if (cookieToken) {
            // Restore to localStorage for instant access
            try {
              localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, cookieToken);
            } catch {}
            return cookieToken;
          }
        }
      }
    } catch (e) {
      console.warn('Failed reading auth token from cookie', e);
    }

    return null;
  }

  static setAuthToken(token: string, remember: boolean = true) {
    if (!token) return;
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } catch (e) {
      console.warn('Failed to save auth token to localStorage', e);
    }

    try {
      if (typeof document !== 'undefined') {
        const maxAge = remember ? 30 * 24 * 60 * 60 : 24 * 60 * 60; // 30 days or 1 day
        document.cookie = `auth_token=${encodeURIComponent(token)}; path=/; max-age=${maxAge}; SameSite=Lax`;
      }
    } catch (e) {
      console.warn('Failed to save auth token to cookie', e);
    }
  }

  static clearAuthToken() {
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.ETAG);
    } catch (e) {
      console.warn('Failed to clear auth token from localStorage', e);
    }

    try {
      if (typeof document !== 'undefined') {
        document.cookie = 'auth_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      }
    } catch (e) {
      console.warn('Failed to clear auth token cookie', e);
    }
  }

  static hasAuthCookie(): boolean {
    try {
      if (typeof document === 'undefined' || !document.cookie) return false;
      return /(?:^|;\s*)auth_token=/.test(document.cookie);
    } catch {
      return false;
    }
  }

  static async logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
      });
    } catch (err) {
      console.warn('Logout request failed:', err);
    } finally {
      this.clearAuthToken();
    }
  }

  static getAuthHeaders(): Record<string, string> {
    const token = this.getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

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

    delete settings.adminPassword;

    return { categories, bookmarks, settings };
  }

  // Initial load: uses Cache-First + Token Revalidation
  static async loadAllData(): Promise<StorageData> {
    let categories: Category[] = [];
    let bookmarks: Bookmark[] = [];
    let settings: AcrylicSettings = { ...DEFAULT_SETTINGS };
    let isCloudflareD1Active = false;
    let d1StatusMessage = '本地存储模式 (当前使用浏览器离线存储)';
    let isAuthenticated = false;
    let hasAdminPassword = false;

    // 1. Read from localStorage first for 0ms instant display
    try {
      const localCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (localCats) categories = JSON.parse(localCats);

      const localBms = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      if (localBms) bookmarks = JSON.parse(localBms);

      const localSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (localSettings) settings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettings) };

      hasAdminPassword = localStorage.getItem(STORAGE_KEYS.HAS_ADMIN_PASSWORD) === 'true';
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

    // 2. Fetch from backend with token header
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/data', { headers, credentials: 'include' });

      if (response.status === 304) {
        isCloudflareD1Active = true;
        this.isD1Connected = true;
        d1StatusMessage = '数据已连接 (本地缓存已是最新)';
        isAuthenticated = Boolean(token);
      } else if (response.ok) {
        const json = await response.json();
        if (json?.status === 'ok' && json?.data) {
          isCloudflareD1Active = true;
          this.isD1Connected = true;
          d1StatusMessage = '数据库已成功连接并同步！';
          isAuthenticated = Boolean(json.isAuthenticated);
          hasAdminPassword = Boolean(json.data.hasAdminPassword);

          try {
            localStorage.setItem(STORAGE_KEYS.HAS_ADMIN_PASSWORD, hasAdminPassword ? 'true' : 'false');
          } catch {}

          if (Array.isArray(json.data.categories)) {
            categories = json.data.categories;
            this.saveLocalCategories(categories);
          }
          if (Array.isArray(json.data.bookmarks)) {
            bookmarks = json.data.bookmarks;
            this.saveLocalBookmarks(bookmarks);
          }
          if (json.data.settings && Object.keys(json.data.settings).length > 0) {
            settings = { ...DEFAULT_SETTINGS, ...json.data.settings };
            delete settings.adminPassword;
            this.saveLocalSettings(settings);
          }
        }
      }
    } catch {
      isCloudflareD1Active = false;
      this.isD1Connected = false;
    }

    return {
      categories,
      bookmarks,
      settings,
      isCloudflareD1Active,
      d1StatusMessage,
      isAuthenticated,
      hasAdminPassword,
    };
  }

  // Login with admin password (supports 30-day Cookie persistence)
  static async login(
    password: string,
    remember: boolean = true
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === 'ok' && data.token) {
        this.setAuthToken(data.token, remember);
        this.isD1Connected = true;
        return {
          success: true,
          message: data.message || (remember ? '登录成功并已记录 30 天 Cookie' : '登录成功'),
        };
      }
      return { success: false, message: data.message || '密码错误，请重试' };
    } catch (e: any) {
      return { success: false, message: '网络连接失败：' + (e?.message || '无法连接到服务器') };
    }
  }

  // Set or update admin password
  static async setAdminPassword(
    newPassword: string,
    currentPassword?: string
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const headers = this.getAuthHeaders();
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ password: newPassword, currentPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === 'ok') {
        if (data.token) {
          this.setAuthToken(data.token, true);
        }
        localStorage.setItem(STORAGE_KEYS.HAS_ADMIN_PASSWORD, 'true');
        return { success: true, message: data.message || '密码设置成功并已保持登录状态' };
      }
      return { success: false, message: data.message || '设置密码失败' };
    } catch (e: any) {
      return { success: false, message: '网络连接失败：' + (e?.message || '无法连接到服务器') };
    }
  }

  // Check token validity
  static async verifyToken(): Promise<boolean> {
    const token = this.getAuthToken();
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        return Boolean(data.valid);
      }
      return false;
    } catch {
      return Boolean(token);
    }
  }

  // Throttled health check
  static async checkD1Status(): Promise<boolean> {
    const now = Date.now();
    if (now - this.lastHealthCheckTime < 30000 && this.lastHealthCheckTime > 0) {
      return this.cachedHealthStatus;
    }

    try {
      const res = await fetch('/api/health', { credentials: 'include' });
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
      const safe = { ...settings };
      delete safe.adminPassword;
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(safe));
    } catch (e) {
      console.warn('LocalStorage settings write failed', e);
    }
  }

  // Settings saver with debounce
  static async saveSettings(settings: AcrylicSettings) {
    this.saveLocalSettings(settings);

    this.pendingSettings = { ...this.pendingSettings, ...settings };
    delete this.pendingSettings.adminPassword;

    if (this.settingsDebounceTimer) {
      clearTimeout(this.settingsDebounceTimer);
    }

    this.settingsDebounceTimer = setTimeout(async () => {
      if (this.pendingSettings) {
        const payload = this.pendingSettings;
        this.pendingSettings = null;
        await this.syncSettings(payload as AcrylicSettings);
      }
    }, 500);
  }

  // Immediate single category sync
  static async syncCategory(category: Category): Promise<boolean> {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(category),
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('Category sync failed', e);
    }
    return false;
  }

  // Immediate single category delete
  static async deleteD1Category(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: this.getAuthHeaders(),
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
      const fallbackRes = await fetch('/api/categories/delete', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ id }),
      });
      if (fallbackRes.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('Category delete failed', e);
    }
    return false;
  }

  // Immediate single bookmark sync
  static async syncBookmark(bookmark: Bookmark): Promise<boolean> {
    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(bookmark),
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('Bookmark sync failed', e);
    }
    return false;
  }

  // Immediate single bookmark delete
  static async deleteD1Bookmark(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/bookmarks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: this.getAuthHeaders(),
      });
      if (res.ok) {
        this.isD1Connected = true;
        return true;
      }
      const fallbackRes = await fetch('/api/bookmarks/delete', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ id }),
      });
      if (fallbackRes.ok) {
        this.isD1Connected = true;
        return true;
      }
    } catch (e) {
      console.warn('Bookmark delete failed', e);
    }
    return false;
  }

  // Sync settings payload
  static async syncSettings(settings: AcrylicSettings): Promise<boolean> {
    try {
      const safe = { ...settings };
      delete safe.adminPassword;
      const res = await fetch('/api/settings', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(safe),
      });
      return res.ok;
    } catch (e) {
      console.warn('Settings sync failed', e);
      return false;
    }
  }

  // Bulk Sync to D1 using atomic batching
  static async bulkSyncToD1(
    categories: Category[],
    bookmarks: Bookmark[],
    settings: AcrylicSettings
  ): Promise<{ success: boolean; message: string }> {
    try {
      const safeSettings = { ...settings };
      delete safeSettings.adminPassword;
      const res = await fetch('/api/sync', {
        method: 'POST',
        credentials: 'include',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ categories, bookmarks, settings: safeSettings }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === 'ok') {
        this.isD1Connected = true;
        return { success: true, message: '数据已全部成功批量同步！' };
      }
      if (res.status === 401) {
        return { success: false, message: '鉴权失败：请先输入管理员密码解锁后再同步' };
      }
      return {
        success: false,
        message: data.message || '同步失败，请检查网络连接',
      };
    } catch {
      return {
        success: false,
        message: '无法连接到 /api/sync，当前处于离线模式',
      };
    }
  }

  // Generate D1 Migration SQL script with current data (sanitized)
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

    // Settings (exclude password)
    for (const [key, val] of Object.entries(settings)) {
      if (key === 'adminPassword') continue;
      const valStr = JSON.stringify(val).replace(/'/g, "''");
      lines.push(
        `INSERT INTO settings (key, value, updated_at) VALUES ('${key}', '${valStr}', ${Date.now()});`
      );
    }

    return lines.join('\n');
  }

  // Restore all defaults
  static async restoreDefaultData(): Promise<{ categories: Category[]; bookmarks: Bookmark[]; settings: AcrylicSettings }> {
    const categories = [...DEFAULT_CATEGORIES];
    const bookmarks = [...DEFAULT_BOOKMARKS];
    const settings = { ...DEFAULT_SETTINGS };
    delete settings.adminPassword;
    this.saveLocalCategories(categories);
    this.saveLocalBookmarks(bookmarks);
    this.saveLocalSettings(settings);
    if (this.isD1Connected) {
      await this.bulkSyncToD1(categories, bookmarks, settings);
    }
    return { categories, bookmarks, settings };
  }

  // Export JSON backup (sanitized, no password)
  static exportJson(categories: Category[], bookmarks: Bookmark[], settings: AcrylicSettings): string {
    const safeSettings = { ...settings };
    delete safeSettings.adminPassword;
    return JSON.stringify(
      {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        categories,
        bookmarks,
        settings: safeSettings,
      },
      null,
      2
    );
  }
}
