import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Bookmark, Category, AcrylicSettings } from './types';
import { StorageService } from './services/storage';
import { AcrylicSidebar } from './components/AcrylicSidebar';
import { AcrylicMainBoard } from './components/AcrylicMainBoard';
import { AcrylicCustomizerModal } from './components/AcrylicCustomizerModal';
import { WallpaperModal } from './components/WallpaperModal';
import { BookmarkModal } from './components/BookmarkModal';
import { CategoryModal } from './components/CategoryModal';
import { CategoryCardModal } from './components/CategoryCardModal';
import { CloudflareD1Modal } from './components/CloudflareD1Modal';
import { AuthModal } from './components/AuthModal';
import { DEFAULT_CATEGORIES, DEFAULT_BOOKMARKS, DEFAULT_SETTINGS } from './data/defaultData';
import { Layers, Image as ImageIcon, Sliders, Sun, Moon, Lock, Unlock, Plus, Sparkles, Smartphone } from 'lucide-react';

export function App() {
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(DEFAULT_BOOKMARKS);
  const [settings, setSettings] = useState<AcrylicSettings>(DEFAULT_SETTINGS);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchTagFilter, setSearchTagFilter] = useState<string | null>(null);

  // System Dark Mode auto detection
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  // Compute active theme mode ('system' | 'light' | 'dark')
  const activeThemeMode: 'light' | 'dark' | 'system' = useMemo(() => {
    if (settings.themeMode) {
      return settings.themeMode;
    }
    if (settings.darkMode !== undefined) {
      return settings.darkMode ? 'dark' : 'light';
    }
    return 'system';
  }, [settings.themeMode, settings.darkMode]);

  // Determine effective isDark boolean
  const isDark = useMemo(() => {
    if (activeThemeMode === 'system') {
      return systemPrefersDark;
    }
    return activeThemeMode === 'dark';
  }, [activeThemeMode, systemPrefersDark]);

  // Derived settings object that ensures darkMode and themeMode are in sync across components
  const effectiveSettings: AcrylicSettings = useMemo(() => ({
    ...settings,
    darkMode: isDark,
    themeMode: activeThemeMode,
  }), [settings, isDark, activeThemeMode]);

  // Auth & Lock state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Modal open states
  const [isAcrylicModalOpen, setIsAcrylicModalOpen] = useState(false);
  const [isWallpaperModalOpen, setIsWallpaperModalOpen] = useState(false);
  const [isBookmarkModalOpen, setIsBookmarkModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isCategoryCardModalOpen, setIsCategoryCardModalOpen] = useState(false);
  const [isCloudflareModalOpen, setIsCloudflareModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Active editing bookmark
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);

  // D1 connection status state
  const [isD1Connected, setIsD1Connected] = useState(false);
  const [d1StatusMessage, setD1StatusMessage] = useState('初始化存储层...');

  // 1. Initial Data Loading (from Cloudflare D1 or local IndexedDB/localStorage fallback)
  const loadInitialData = useCallback(async () => {
    try {
      const data = await StorageService.loadAllData();
      setIsD1Connected(data.isCloudflareD1Active);
      setD1StatusMessage(data.d1StatusMessage);

      if (data.categories && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (data.bookmarks && data.bookmarks.length > 0) {
        setBookmarks(data.bookmarks);
      }
      if (data.settings) {
        setSettings(data.settings);
      }
    } catch (err) {
      console.error('Failed loading data from storage:', err);
      setIsD1Connected(false);
      setD1StatusMessage('存储层已就绪 (本地模式)');
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Sync effective isDark to <html> class for tailwind dark mode
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // 2. Settings updater
  const handleUpdateSettings = async (newSettings: Partial<AcrylicSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    await StorageService.saveSettings(updated);
  };

  const handleToggleDarkMode = () => {
    // Cycle theme modes: system -> light -> dark -> system
    let nextMode: 'light' | 'dark' | 'system' = 'light';
    if (activeThemeMode === 'system') {
      nextMode = 'light';
    } else if (activeThemeMode === 'light') {
      nextMode = 'dark';
    } else if (activeThemeMode === 'dark') {
      nextMode = 'system';
    }

    const nextIsDark = nextMode === 'system' ? systemPrefersDark : nextMode === 'dark';
    handleUpdateSettings({
      themeMode: nextMode,
      darkMode: nextIsDark,
    });
  };

  // 3. Category actions
  const handleAddCategory = async (cat: Category) => {
    const updated = [...categories, cat];
    setCategories(updated);
    StorageService.saveLocalCategories(updated);
    await StorageService.syncCategory(cat);
  };

  const handleUpdateCategory = async (cat: Category) => {
    const updated = categories.map((c) => (c.id === cat.id ? cat : c));
    setCategories(updated);
    StorageService.saveLocalCategories(updated);
    await StorageService.syncCategory(cat);
  };

  const handleDeleteCategory = async (id: string) => {
    const updated = categories.filter((c) => c.id !== id);
    setCategories(updated);
    if (selectedCategoryId === id) {
      setSelectedCategoryId('all');
    }
    // Re-assign any bookmarks in this category to fallback category
    const fallbackId = updated[0]?.id || 'fav';
    const updatedBookmarks = bookmarks.map((b) =>
      b.categoryId === id ? { ...b, categoryId: fallbackId } : b
    );
    setBookmarks(updatedBookmarks);
    StorageService.saveLocalCategories(updated);
    StorageService.saveLocalBookmarks(updatedBookmarks);
    await StorageService.deleteD1Category(id);
  };

  // 4. Bookmark actions
  const handleSaveBookmark = async (bookmark: Bookmark) => {
    const existingIndex = bookmarks.findIndex((b) => b.id === bookmark.id);
    let updated: Bookmark[];
    if (existingIndex >= 0) {
      updated = [...bookmarks];
      updated[existingIndex] = bookmark;
    } else {
      updated = [bookmark, ...bookmarks];
    }
    setBookmarks(updated);
    StorageService.saveLocalBookmarks(updated);
    await StorageService.syncBookmark(bookmark);
  };

  const handleDeleteBookmark = async (id: string) => {
    const updated = bookmarks.filter((b) => b.id !== id);
    setBookmarks(updated);
    StorageService.saveLocalBookmarks(updated);
    await StorageService.deleteD1Bookmark(id);
  };

  const handleTogglePin = async (bm: Bookmark) => {
    const updated = bookmarks.map((b) =>
      b.id === bm.id ? { ...b, isPinned: !b.isPinned } : b
    );
    setBookmarks(updated);
    await StorageService.saveBookmarks(updated);
  };

  const handleOpenBookmark = async (bm: Bookmark) => {
    // Open in new tab
    window.open(bm.url, '_blank', 'noopener,noreferrer');
  };

  // 5. Bulk Data imported (from JSON backup or D1 sync)
  const handleDataImported = async (data: {
    categories: Category[];
    bookmarks: Bookmark[];
    settings: AcrylicSettings;
  }) => {
    setCategories(data.categories);
    setBookmarks(data.bookmarks);
    setSettings(data.settings);
    await StorageService.saveCategories(data.categories);
    await StorageService.saveBookmarks(data.bookmarks);
    await StorageService.saveSettings(data.settings);
  };

  // Auth & Lock Logic
  const handleUnlock = useCallback(
    (inputPwd: string) => {
      if (settings.adminPassword && inputPwd === settings.adminPassword) {
        setIsUnlocked(true);
        return true;
      }
      return false;
    },
    [settings.adminPassword]
  );

  const handleSetPassword = useCallback(
    async (newPassword: string) => {
      const updated = { ...settings, adminPassword: newPassword };
      setSettings(updated);
      await StorageService.saveSettings(updated);
      await StorageService.syncAdminPassword(newPassword);
      setIsUnlocked(true);
    },
    [settings]
  );

  const handleLock = useCallback(() => {
    setIsUnlocked(false);
  }, []);

  // Filter categories and bookmarks based on auth state
  const visibleCategories = useMemo(() => {
    return isUnlocked ? categories : categories.filter((c) => !c.isPrivate);
  }, [categories, isUnlocked]);

  const privateCategoryIds = useMemo(() => {
    return new Set(categories.filter((c) => c.isPrivate).map((c) => c.id));
  }, [categories]);

  const visibleBookmarks = useMemo(() => {
    if (isUnlocked) return bookmarks;
    return bookmarks.filter((b) => !privateCategoryIds.has(b.categoryId));
  }, [bookmarks, isUnlocked, privateCategoryIds]);

  // Reset selected category to 'all' if active category becomes hidden
  useEffect(() => {
    if (!isUnlocked && selectedCategoryId !== 'all') {
      const activeCat = categories.find((c) => c.id === selectedCategoryId);
      if (activeCat?.isPrivate) {
        setSelectedCategoryId('all');
      }
    }
  }, [isUnlocked, selectedCategoryId, categories]);

  // 6. Compute counts per category
  const bookmarkCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of visibleBookmarks) {
      counts[b.categoryId] = (counts[b.categoryId] || 0) + 1;
    }
    return counts;
  }, [visibleBookmarks]);

  return (
    <div className={`relative w-full h-screen h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col font-sans select-none ${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-800'}`}>
      {/* 1. Fullscreen Panoramic Background Image ("背景图") */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center transition-all duration-700 pointer-events-none transform scale-105"
        style={{
          backgroundImage: `url("${settings.backgroundUrl}")`,
          filter: `blur(${settings.backgroundBlur}px) brightness(${settings.backgroundBrightness}%)`,
        }}
      />

      {/* Subtle Ambient Light or Dark Tint Gradients */}
      {isDark ? (
        <div className="fixed inset-0 z-0 bg-slate-950/50 backdrop-contrast-125 transition-opacity duration-500 pointer-events-none" />
      ) : (
        <div className="fixed inset-0 z-0 bg-gradient-to-t from-white/30 via-transparent to-white/20 pointer-events-none" />
      )}

      {/* 2. Main Content Container matching layout */}
      <div className="relative z-10 w-full h-full max-h-full flex flex-col p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 lg:p-6 overflow-hidden max-w-[1800px] mx-auto min-h-0">
        {/* Mobile Header Bar (shown on smaller screens) */}
        <div className={`lg:hidden flex items-center justify-between p-2.5 mb-2.5 rounded-2xl backdrop-blur-xl border shadow-md transition-colors ${
          isDark
            ? 'bg-slate-900/85 border-slate-700/80 text-slate-100'
            : 'bg-white/85 border-white/90 text-slate-800'
        }`}>
          {/* Brand header on mobile top bar */}
          <div className="flex items-center gap-2 px-1 py-1 text-xs font-bold select-none">
            <div className="w-7 h-7 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight">轻阅导航</span>

            {/* Storage Mode Pill on Mobile */}
            <button
              onClick={() => setIsCloudflareModalOpen(true)}
              title={isD1Connected ? '已连接 Cloudflare D1 边缘数据库' : '本地离线模式 (点击绑定 D1)'}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                isD1Connected
                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                  : isDark
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isD1Connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isD1Connected ? 'D1 模式' : '本地模式'}</span>
            </button>
          </div>

          {/* Center/Right quick action buttons */}
          <div className="flex items-center gap-1.5">
            {/* Lock status */}
            <button
              onClick={() => setIsAuthModalOpen(true)}
              title={isUnlocked ? '已登录管理模式' : '点击密码解锁'}
              className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 border ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                  : isDark
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : 'bg-amber-50 text-amber-600 border-amber-200'
              }`}
            >
              {isUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </button>

            {/* Dark Mode */}
            <button
              onClick={handleToggleDarkMode}
              className={`p-2 rounded-xl cursor-pointer active:scale-95 transition-colors ${
                isDark ? 'bg-slate-800 text-sky-400' : 'bg-slate-100 text-slate-700'
              }`}
              title={
                activeThemeMode === 'system'
                  ? `跟随系统 (${isDark ? '当前系统为暗色' : '当前系统为浅色'})`
                  : activeThemeMode === 'dark'
                  ? '手动深色模式 (点击切换为跟随系统)'
                  : '手动浅色模式 (点击切换为深色模式)'
              }
            >
              {activeThemeMode === 'system' ? (
                <Smartphone className="w-4 h-4 text-sky-400" />
              ) : isDark ? (
                <Moon className="w-4 h-4 text-amber-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </button>

            {/* Wallpaper */}
            <button
              onClick={() => setIsWallpaperModalOpen(true)}
              className={`p-2 rounded-xl cursor-pointer active:scale-95 transition-colors ${
                isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="换壁纸"
            >
              <ImageIcon className="w-4 h-4 text-emerald-500" />
            </button>

            {/* Acrylic Customizer */}
            <button
              onClick={() => setIsAcrylicModalOpen(true)}
              className={`p-2 rounded-xl cursor-pointer active:scale-95 transition-colors ${
                isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="透明度"
            >
              <Sliders className="w-4 h-4 text-indigo-500" />
            </button>
          </div>
        </div>

        {/* Desktop Dual-Panel Layout: Left Sidebar + Right Main Board */}
        <div className="flex-1 min-h-0 flex gap-5 items-stretch relative overflow-hidden">
          {/* Left Vertical Acrylic Board ("亚克力背板") */}
          <div className="hidden lg:flex h-full min-h-0">
            <AcrylicSidebar
              categories={categories}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={(id) => {
                setSelectedCategoryId(id);
                setSearchTagFilter(null);
              }}
              bookmarkCounts={bookmarkCounts}
              totalBookmarksCount={visibleBookmarks.length}
              settings={effectiveSettings}
              onOpenWallpaperModal={() => setIsWallpaperModalOpen(true)}
              onOpenAcrylicModal={() => setIsAcrylicModalOpen(true)}
              onOpenCloudflareModal={() => setIsCloudflareModalOpen(true)}
              onOpenCategoryModal={() => {
                if (!isUnlocked) {
                  setIsAuthModalOpen(true);
                } else {
                  setIsCategoryModalOpen(true);
                }
              }}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onToggleDarkMode={handleToggleDarkMode}
              isD1Connected={isD1Connected}
              isUnlocked={isUnlocked}
            />
          </div>

          {/* Mobile Drawer Overlay */}
          {isMobileSidebarOpen && (
            <div
              className="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex transition-opacity animate-in fade-in duration-200"
              onClick={() => setIsMobileSidebarOpen(false)}
            >
              <div
                className="relative w-[85vw] max-w-[320px] sm:w-80 h-full overflow-hidden shadow-2xl animate-in slide-in-from-left duration-300"
                onClick={(e) => e.stopPropagation()}
              >
                <AcrylicSidebar
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={(id) => {
                    setSelectedCategoryId(id);
                    setSearchTagFilter(null);
                    setIsMobileSidebarOpen(false);
                  }}
                  bookmarkCounts={bookmarkCounts}
                  totalBookmarksCount={visibleBookmarks.length}
                  settings={effectiveSettings}
                  onOpenWallpaperModal={() => {
                    setIsMobileSidebarOpen(false);
                    setIsWallpaperModalOpen(true);
                  }}
                  onOpenAcrylicModal={() => {
                    setIsMobileSidebarOpen(false);
                    setIsAcrylicModalOpen(true);
                  }}
                  onOpenCloudflareModal={() => {
                    setIsMobileSidebarOpen(false);
                    setIsCloudflareModalOpen(true);
                  }}
                  onOpenCategoryModal={() => {
                    setIsMobileSidebarOpen(false);
                    if (!isUnlocked) {
                      setIsAuthModalOpen(true);
                    } else {
                      setIsCategoryModalOpen(true);
                    }
                  }}
                  onOpenAuthModal={() => {
                    setIsMobileSidebarOpen(false);
                    setIsAuthModalOpen(true);
                  }}
                  onToggleDarkMode={handleToggleDarkMode}
                  isD1Connected={isD1Connected}
                  isUnlocked={isUnlocked}
                  isMobileDrawer={true}
                  onCloseMobileDrawer={() => setIsMobileSidebarOpen(false)}
                />
              </div>
            </div>
          )}

          {/* Right Wide Acrylic Main Board ("亚克力背板") */}
          <AcrylicMainBoard
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            bookmarks={visibleBookmarks}
            settings={effectiveSettings}
            searchTagFilter={searchTagFilter}
            onSelectTagFilter={setSearchTagFilter}
            onOpenBookmark={handleOpenBookmark}
            onEditBookmark={(bm) => {
              if (!isUnlocked) {
                setIsAuthModalOpen(true);
                return;
              }
              setEditingBookmark(bm);
              setIsBookmarkModalOpen(true);
            }}
            onDeleteBookmark={(id) => {
              if (!isUnlocked) {
                setIsAuthModalOpen(true);
                return;
              }
              handleDeleteBookmark(id);
            }}
            onTogglePin={(bm) => {
              if (!isUnlocked) {
                setIsAuthModalOpen(true);
                return;
              }
              handleTogglePin(bm);
            }}
            onAddNew={() => {
              if (!isUnlocked) {
                setIsAuthModalOpen(true);
                return;
              }
              setEditingBookmark(null);
              setIsBookmarkModalOpen(true);
            }}
            isUnlocked={isUnlocked}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onOpenCategoryCardModal={() => setIsCategoryCardModalOpen(true)}
            isD1Connected={isD1Connected}
            onOpenCloudflareModal={() => setIsCloudflareModalOpen(true)}
          />
        </div>
      </div>

      {/* Modals */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        isUnlocked={isUnlocked}
        adminPassword={settings.adminPassword}
        onUnlock={handleUnlock}
        onSetPassword={handleSetPassword}
        onLock={handleLock}
        darkMode={isDark}
      />
      <AcrylicCustomizerModal
        isOpen={isAcrylicModalOpen}
        onClose={() => setIsAcrylicModalOpen(false)}
        settings={effectiveSettings}
        onUpdateSettings={handleUpdateSettings}
      />

      <WallpaperModal
        isOpen={isWallpaperModalOpen}
        onClose={() => setIsWallpaperModalOpen(false)}
        settings={effectiveSettings}
        onUpdateSettings={handleUpdateSettings}
      />

      <BookmarkModal
        isOpen={isBookmarkModalOpen}
        onClose={() => {
          setIsBookmarkModalOpen(false);
          setEditingBookmark(null);
        }}
        onSave={handleSaveBookmark}
        categories={categories}
        initialBookmark={editingBookmark}
        defaultCategoryId={selectedCategoryId}
        darkMode={isDark}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        onUpdateCategory={handleUpdateCategory}
        darkMode={isDark}
      />

      <CategoryCardModal
        isOpen={isCategoryCardModalOpen}
        onClose={() => setIsCategoryCardModalOpen(false)}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={(id) => {
          setSelectedCategoryId(id);
          setSearchTagFilter(null);
          setIsCategoryCardModalOpen(false);
        }}
        bookmarkCounts={bookmarkCounts}
        totalBookmarksCount={visibleBookmarks.length}
        darkMode={isDark}
        isUnlocked={isUnlocked}
        onDeleteCategory={handleDeleteCategory}
        onAddCategory={handleAddCategory}
        onUpdateCategory={handleUpdateCategory}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenCategoryManager={() => {
          setIsCategoryCardModalOpen(false);
          if (!isUnlocked) {
            setIsAuthModalOpen(true);
          } else {
            setIsCategoryModalOpen(true);
          }
        }}
        settings={effectiveSettings}
      />

      <CloudflareD1Modal
        isOpen={isCloudflareModalOpen}
        onClose={() => setIsCloudflareModalOpen(false)}
        categories={categories}
        bookmarks={bookmarks}
        settings={effectiveSettings}
        isD1Connected={isD1Connected}
        d1StatusMessage={d1StatusMessage}
        onDataImported={handleDataImported}
        onRecheckConnection={loadInitialData}
      />
    </div>
  );
}

export default App;
