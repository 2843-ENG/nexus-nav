import React from 'react';
import { Bookmark, Category, AcrylicSettings } from '../types';
import { SearchBar } from './SearchBar';
import { BookmarkGrid } from './BookmarkGrid';

interface AcrylicMainBoardProps {
  categories: Category[];
  selectedCategoryId: string;
  bookmarks: Bookmark[];
  settings: AcrylicSettings;
  searchTagFilter: string | null;
  onSelectTagFilter: (tag: string | null) => void;
  onOpenBookmark: (bookmark: Bookmark) => void;
  onEditBookmark: (bookmark: Bookmark) => void;
  onDeleteBookmark: (id: string) => void;
  onTogglePin: (bookmark: Bookmark) => void;
  onAddNew: () => void;
  isUnlocked?: boolean;
  onOpenAuthModal?: () => void;
  onOpenCategoryCardModal?: () => void;
  isD1Connected?: boolean;
  onOpenCloudflareModal?: () => void;
}

export const AcrylicMainBoard: React.FC<AcrylicMainBoardProps> = ({
  categories,
  selectedCategoryId,
  bookmarks,
  settings,
  searchTagFilter,
  onSelectTagFilter,
  onOpenBookmark,
  onEditBookmark,
  onDeleteBookmark,
  onTogglePin,
  onAddNew,
  isUnlocked = false,
  onOpenAuthModal,
  onOpenCategoryCardModal,
  isD1Connected = false,
  onOpenCloudflareModal,
}) => {
  const [searchKeyword, setSearchKeyword] = React.useState('');
  const isDark = !!settings.darkMode;

  // Determine active category name
  const activeCategory = categories.find((c) => c.id === selectedCategoryId);
  const activeCategoryName = selectedCategoryId === 'all' ? '全部收藏' : activeCategory?.name || '分类收藏';

  // Filter bookmarks by category
  const filteredBookmarks = React.useMemo(() => {
    if (selectedCategoryId === 'all') {
      return bookmarks;
    }
    return bookmarks.filter((b) => b.categoryId === selectedCategoryId);
  }, [bookmarks, selectedCategoryId]);

  return (
    <main
      id="acrylic-main-board"
      className="flex-1 min-h-0 flex flex-col h-full rounded-2xl sm:rounded-3xl transition-all duration-300 relative overflow-hidden select-none"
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
        className={`absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r pointer-events-none ${
          isDark
            ? 'from-transparent via-white/20 to-transparent'
            : 'from-transparent via-white/90 to-transparent'
        }`}
      />

      {/* Bottom Specular Rim Sheen matching top */}
      <div
        className={`absolute inset-x-8 bottom-0 h-[1px] bg-gradient-to-r pointer-events-none ${
          isDark
            ? 'from-transparent via-white/10 to-transparent'
            : 'from-transparent via-white/70 to-transparent'
        }`}
      />

      {/* Top Header Section with In-Site Search Bar */}
      <div
        className={`p-3.5 sm:p-6 pb-3 sm:pb-4 border-b shrink-0 transition-colors ${
          isDark ? 'border-slate-800/80' : 'border-slate-200/40'
        }`}
      >
        <div className="flex flex-col gap-4">
          <SearchBar
            searchKeyword={searchKeyword}
            onSearchChange={setSearchKeyword}
            bookmarks={bookmarks}
            onOpenBookmark={onOpenBookmark}
            acrylicOpacity={settings.opacity}
            isDarkMode={isDark}
          />
        </div>
      </div>

      {/* Main Content Area (Scrollable) */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:px-6 sm:py-5 pb-12 sm:pb-10 scrollbar-thin scrollbar-thumb-slate-300/40">
        <BookmarkGrid
          bookmarks={filteredBookmarks}
          categories={categories}
          activeCategoryName={activeCategoryName}
          searchKeyword={searchKeyword}
          onOpenBookmark={onOpenBookmark}
          onEditBookmark={onEditBookmark}
          onDeleteBookmark={onDeleteBookmark}
          onTogglePin={onTogglePin}
          onAddNew={onAddNew}
          settings={settings}
          searchTagFilter={searchTagFilter}
          onSelectTagFilter={onSelectTagFilter}
          isUnlocked={isUnlocked}
          onOpenAuthModal={onOpenAuthModal}
          onOpenCategoryCardModal={onOpenCategoryCardModal}
          isD1Connected={isD1Connected}
          onOpenCloudflareModal={onOpenCloudflareModal}
        />
      </div>
    </main>
  );
};
