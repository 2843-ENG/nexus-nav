export interface Bookmark {
  id: string;
  title: string;
  url: string;
  description?: string;
  categoryId: string;
  icon?: string;
  isPinned?: boolean;
  clicks?: number;
  tags?: string[];
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  iconName: string;
  sortOrder: number;
  isPrivate?: boolean;
}

export interface AcrylicSettings {
  opacity: number; // 0.2 ~ 0.95, default 0.78
  blur: number; // 4 ~ 32px, default 16
  cardOpacity: number; // 0.3 ~ 0.95, default 0.65
  borderStrength: number; // 0.1 ~ 0.8, default 0.4
  backgroundUrl: string;
  backgroundBlur: number; // 0 ~ 20px, default 0
  backgroundBrightness: number; // 70 ~ 120%, default 100
  searchEngine: string; // 'baidu' | 'google' | 'bing' | 'github' | 'bilibili'
  openInNewTab: boolean;
  darkMode?: boolean;
  themeMode?: 'light' | 'dark' | 'system';
  adminPassword?: string;
}

export interface SearchEngineOption {
  id: string;
  name: string;
  icon: string;
  searchUrl: string;
  placeholder: string;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  thumbnail: string;
  url: string;
  category: string;
}
