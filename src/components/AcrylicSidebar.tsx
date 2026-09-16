import React, { useState, useEffect } from 'react';
import { Category, AcrylicSettings } from '../types';
import {
  Layers,
  Sparkles,
  Sliders,
  Image as ImageIcon,
  Clock,
  Calendar,
  Cloud,
  CheckCircle2,
  Plus,
  Moon,
  Sun,
  Code2,
  Briefcase,
  Coffee,
  Palette,
  Compass,
  Bookmark,
  Hash,
  Star,
  Lock,
  Unlock,
  X,
  Database,
  Smartphone,
} from 'lucide-react';
import { IconRenderer } from './IconRenderer';

interface AcrylicSidebarProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  onOpenAcrylicModal: () => void;
  onOpenWallpaperModal: () => void;
  onOpenCloudflareModal: () => void;
  onOpenCategoryModal: () => void;
  onOpenAuthModal: () => void;
  onToggleDarkMode: () => void;
  settings: AcrylicSettings;
  bookmarkCounts: Record<string, number>;
  totalBookmarksCount: number;
  isD1Connected: boolean;
  isUnlocked: boolean;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
}

export const AcrylicSidebar: React.FC<AcrylicSidebarProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onOpenAcrylicModal,
  onOpenWallpaperModal,
  onOpenCloudflareModal,
  onOpenCategoryModal,
  onOpenAuthModal,
  onToggleDarkMode,
  settings,
  bookmarkCounts,
  totalBookmarksCount,
  isD1Connected,
  isUnlocked,
  isMobileDrawer = false,
  onCloseMobileDrawer,
}) => {
  const isDark = !!settings.darkMode;
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  const visibleCategories = isUnlocked
    ? categories
    : categories.filter((c) => !c.isPrivate);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = currentTime.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const dateStr = currentTime.toLocaleDateString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  });

  const currentHour = currentTime.getHours();
  let greeting = '专注工作，保持热爱';
  if (currentHour >= 5 && currentHour < 12) greeting = '晨光熹微，开启高效一天';
  else if (currentHour >= 12 && currentHour < 14) greeting = '午间时光，注意适当休息';
  else if (currentHour >= 14 && currentHour < 18) greeting = '午后沉思，灵感自在流淌';
  else if (currentHour >= 18 && currentHour < 23) greeting = '夜幕初上，享受静谧时光';
  else greeting = '夜深人静，早点休息别熬夜';

  return (
    <aside
      id="acrylic-sidebar"
      className={`shrink-0 flex flex-col h-full min-h-0 transition-all duration-300 relative select-none ${
        isMobileDrawer ? 'w-full rounded-r-3xl rounded-l-none' : 'w-72 rounded-3xl'
      }`}
      style={{
        backgroundColor: isDark
          ? `rgba(15, 23, 42, ${Math.min(settings.opacity + 0.1, 0.94)})`
          : `rgba(255, 255, 255, ${settings.opacity})`,
        backdropFilter: `blur(${settings.blur}px) saturate(${isDark ? '140%' : '180%'})`,
        WebkitBackdropFilter: `blur(${settings.blur}px) saturate(${isDark ? '140%' : '180%'})`,
        border: isDark
          ? `1px solid rgba(255, 255, 255, 0.12)`
          : `1px solid rgba(255, 255, 255, ${Math.min(settings.borderStrength + 0.35, 0.9)})`,
        boxShadow: isDark
          ? `
            0 20px 45px -15px rgba(0, 0, 0, 0.6),
            0 0 0 1px rgba(255, 255, 255, 0.08) inset,
            0 2px 8px 0 rgba(255, 255, 255, 0.05) inset
          `
          : `
            0 20px 40px -15px rgba(15, 23, 42, 0.08),
            0 0 0 1px rgba(255, 255, 255, 0.6) inset,
            0 2px 8px 0 rgba(255, 255, 255, 0.8) inset
          `,
      }}
    >
      {/* Top Specular Rim Sheen */}
      <div
        className={`absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r pointer-events-none ${
          isDark
            ? 'from-transparent via-white/20 to-transparent'
            : 'from-transparent via-white/80 to-transparent'
        }`}
      />

      {/* Brand & Time Card */}
      <div className="p-5 pb-3">
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400/90 via-orange-400 to-rose-400 flex items-center justify-center text-white shadow-md shadow-orange-500/20 border border-white/60">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className={`text-base font-bold tracking-tight leading-none ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                轻阅导航
              </h1>
              <span className={`text-[11px] font-medium tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Acrylic Startpage
              </span>
            </div>
          </div>

          {/* Right Controls: Dark Mode Toggle & Auth Lock & Close (Mobile) */}
          <div className="flex items-center gap-1.5">
            <button
              id="btn-auth-lock"
              type="button"
              onClick={onOpenAuthModal}
              title={isUnlocked ? '已登录管理模式 (点击管理/修改密码)' : '当前为只读模式 (点击输入密码解锁编辑与私密分类)'}
              className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 border flex items-center gap-1 text-xs font-bold ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 border-emerald-500/30 shadow-xs'
                  : isDark
                  ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border-amber-500/30 shadow-xs'
                  : 'bg-amber-50 text-amber-600 hover:bg-amber-100 border-amber-200 shadow-xs'
              }`}
            >
              {isUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </button>

            <button
              id="btn-toggle-dark-mode"
              type="button"
              onClick={onToggleDarkMode}
              title={isDark ? '切换为浅色模式' : '切换为暗色模式'}
              className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 border ${
                isDark
                  ? 'bg-slate-800/80 text-amber-400 hover:bg-slate-700/80 border-slate-700/80 shadow-xs'
                  : 'bg-white/80 text-slate-600 hover:bg-white hover:text-amber-500 border-white/90 shadow-xs'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isMobileDrawer && onCloseMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                title="关闭侧边菜单"
                className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 border ${
                  isDark
                    ? 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border-slate-700'
                    : 'bg-white/80 text-slate-500 hover:text-slate-800 border-white/90 shadow-xs'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Live Clock Card */}
        <div
          className={`p-3.5 rounded-2xl border shadow-xs mb-1 transition-colors ${
            isDark
              ? 'bg-slate-800/50 border-slate-700/60'
              : 'bg-white/50 border-white/70'
          }`}
        >
          <div className="flex items-baseline justify-between mb-1">
            <div
              className={`text-2xl font-black tracking-tight tabular-nums font-mono ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {timeStr || '12:00:00'}
            </div>
            <div className={`text-xs font-semibold flex items-center gap-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <Calendar className={`w-3.5 h-3.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
              {dateStr}
            </div>
          </div>
          <div
            className={`text-[12px] font-medium truncate flex items-center gap-1.5 pt-0.5 border-t ${
              isDark ? 'border-slate-700/50 text-slate-400' : 'border-slate-200/50 text-slate-600'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            {greeting}
          </div>
        </div>

        {/* Current Storage Mode Indicator Prompt (本地模式 vs D1数据库模式) */}
        <button
          id="btn-sidebar-storage-mode"
          type="button"
          onClick={onOpenCloudflareModal}
          title={isD1Connected ? '已连接 Cloudflare D1 边缘数据库 (点击查看/同步)' : '当前为本地离线模式 (点击查看并绑定 D1 数据库)'}
          className={`w-full p-2.5 rounded-2xl border text-left transition-all cursor-pointer active:scale-98 group ${
            isD1Connected
              ? isDark
                ? 'bg-emerald-950/40 border-emerald-500/30 hover:bg-emerald-950/60 text-emerald-300'
                : 'bg-emerald-50/90 border-emerald-200 hover:bg-emerald-100/80 text-emerald-800'
              : isDark
              ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800 text-slate-300'
              : 'bg-amber-50/70 border-amber-200/80 hover:bg-amber-100/70 text-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0">
                {isD1Connected && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isD1Connected ? 'bg-emerald-500' : 'bg-amber-400'}`} />
              </span>
              <span className="text-xs font-bold tracking-tight truncate">
                {isD1Connected ? 'Cloudflare D1 数据库模式' : '本地存储模式'}
              </span>
            </div>
            <Database className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:scale-110 ${isD1Connected ? 'text-emerald-500' : 'text-amber-500'}`} />
          </div>
          <p className={`text-[11px] mt-1 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {isD1Connected ? '边缘数据库已连接 · 实时同步' : '当前使用浏览器离线存储 (点击配置 D1)'}
          </p>
        </button>
      </div>

      {/* Navigation Categories Header */}
      <div className="px-5 pt-2 pb-1 flex items-center justify-between">
        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
          <Layers className="w-3.5 h-3.5" />
          分类导航
        </span>
        <button
          id="manage-categories-btn"
          onClick={onOpenCategoryModal}
          className="text-[11px] font-semibold text-sky-500 hover:text-sky-400 flex items-center gap-0.5 hover:underline cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          管理分类
        </button>
      </div>

      {/* Scrollable Category List */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-1 space-y-1 scrollbar-thin scrollbar-thumb-slate-300/40">
        {/* All Bookmarks Tab */}
        <button
          id="cat-tab-all"
          onClick={() => onSelectCategory('all')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            selectedCategoryId === 'all'
              ? isDark
                ? 'bg-sky-500/25 text-sky-300 shadow-xs border border-sky-400/40 font-bold'
                : 'bg-sky-500/15 text-sky-900 shadow-xs border border-sky-400/40 font-bold'
              : isDark
              ? 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent'
              : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`p-1.5 rounded-lg ${
                selectedCategoryId === 'all'
                  ? 'bg-sky-500 text-white'
                  : isDark
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-slate-100/80 text-slate-600'
              }`}
            >
              <Layers className="w-4 h-4" />
            </div>
            <span>全部收藏</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
              selectedCategoryId === 'all'
                ? isDark
                  ? 'bg-sky-500/30 text-sky-200'
                  : 'bg-sky-500/20 text-sky-800'
                : isDark
                ? 'bg-slate-800 text-slate-400'
                : 'bg-slate-200/60 text-slate-500'
            }`}
          >
            {totalBookmarksCount}
          </span>
        </button>

        {/* User & Default Categories */}
        {visibleCategories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          const count = bookmarkCounts[cat.id] || 0;

          return (
            <button
              key={cat.id}
              id={`cat-tab-${cat.id}`}
              onClick={() => onSelectCategory(cat.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? isDark
                    ? 'bg-sky-500/25 text-sky-300 shadow-xs border border-sky-400/40 font-bold'
                    : 'bg-sky-500/15 text-sky-900 shadow-xs border border-sky-400/40 font-bold'
                  : isDark
                  ? 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 border border-transparent'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <div
                  className={`p-1.5 rounded-lg shrink-0 ${
                    isSelected
                      ? 'bg-sky-500 text-white'
                      : isDark
                      ? 'bg-slate-800 text-slate-400'
                      : 'bg-slate-100/80 text-slate-600'
                  }`}
                >
                  <IconRenderer name={cat.iconName} className="w-4 h-4" />
                </div>
                <span className="truncate">{cat.name}</span>
                {cat.isPrivate && (
                  <Lock className="w-3 h-3 text-amber-500 shrink-0" title="仅登录可见分类" />
                )}
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums shrink-0 ${
                  isSelected
                    ? isDark
                      ? 'bg-sky-500/30 text-sky-200'
                      : 'bg-sky-500/20 text-sky-800'
                    : isDark
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-slate-200/60 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Acrylic & Settings Dock */}
      <div
        className={`p-3.5 border-t space-y-1.5 ${
          isDark ? 'border-slate-800/80 bg-slate-950/20' : 'border-slate-200/50 bg-white/20'
        }`}
      >
        {/* Theme Mode Quick Toggle */}
        <button
          id="btn-toggle-theme-mode"
          onClick={onToggleDarkMode}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border shadow-xs transition-all cursor-pointer ${
            isDark
              ? 'bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 border-slate-700/70'
              : 'bg-white/60 hover:bg-white text-slate-700 hover:text-slate-900 border-white/80'
          }`}
          title="点击切换色彩模式 (跟随系统 / 浅色 / 深色)"
        >
          <div className="flex items-center gap-2">
            {settings.themeMode === 'system' || (!settings.themeMode && settings.darkMode === undefined) ? (
              <Smartphone className="w-4 h-4 text-sky-400" />
            ) : isDark ? (
              <Moon className="w-4 h-4 text-amber-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <span>主题模式</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md font-sans text-[11px] ${
              isDark ? 'bg-slate-900/80 text-sky-300 border border-slate-700' : 'bg-sky-50 text-sky-700'
            }`}
          >
            {settings.themeMode === 'system' ? '跟随系统' : settings.themeMode === 'dark' || (settings.darkMode && !settings.themeMode) ? '深色模式' : '浅色模式'}
          </span>
        </button>

        {/* Acrylic Opacity Control quick toggle */}
        <button
          id="btn-open-acrylic-modal"
          onClick={onOpenAcrylicModal}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border shadow-xs transition-all cursor-pointer ${
            isDark
              ? 'bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 border-slate-700/70'
              : 'bg-white/60 hover:bg-white text-slate-700 hover:text-slate-900 border-white/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>亚克力透明度</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md font-mono text-[11px] ${
              isDark ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/50' : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            {Math.round(settings.opacity * 100)}%
          </span>
        </button>

        {/* Change Wallpaper */}
        <button
          id="btn-open-wallpaper-modal"
          onClick={onOpenWallpaperModal}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border shadow-xs transition-all cursor-pointer ${
            isDark
              ? 'bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 border-slate-700/70'
              : 'bg-white/60 hover:bg-white text-slate-700 hover:text-slate-900 border-white/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-emerald-400" />
            <span>更换背景图</span>
          </div>
          <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>精美图库</span>
        </button>
      </div>
    </aside>
  );
};
