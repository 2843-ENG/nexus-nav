import { Category, Bookmark, AcrylicSettings, SearchEngineOption } from '../types';

export const DEFAULT_SETTINGS: AcrylicSettings = {
  opacity: 0.82, // 82% acrylic opacity
  blur: 18, // 18px backdrop-filter blur
  cardOpacity: 0.68,
  borderStrength: 0.45,
  backgroundUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=2560&auto=format&fit=crop&q=85',
  backgroundBlur: 0,
  backgroundBrightness: 100,
  searchEngine: 'baidu',
  openInNewTab: true,
  darkMode: false,
  themeMode: 'system',
};

export const SEARCH_ENGINES: SearchEngineOption[] = [

];

export const DEFAULT_CATEGORIES: Category[] = [

];

export const DEFAULT_BOOKMARKS: Bookmark[] = [

];
