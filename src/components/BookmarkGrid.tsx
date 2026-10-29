import React, { useState, useRef } from 'react';
import { Bookmark, Category, AcrylicSettings } from '../types';
import { 
  Pin, 
  ExternalLink, 
  Edit3, 
  Trash2, 
  Copy, 
  Plus, 
  Check, 
  Globe,
  Layers
} from 'lucide-react';
import { IconRenderer } from './IconRenderer';

interface BookmarkGridProps {
  bookmarks: Bookmark[];
  categories: Category[];
  activeCategoryName: string;
  searchKeyword?: string;
  onOpenBookmark: (bookmark: Bookmark) => void;
  onEditBookmark: (bookmark: Bookmark) => void;
  onDeleteBookmark: (id: string) => void;
  onTogglePin: (bookmark: Bookmark) => void;
  onAddNew: () => void;
  settings: AcrylicSettings;
  searchTagFilter: string | null;
  onSelectTagFilter: (tag: string | null) => void;
  isUnlocked?: boolean;
  onOpenAuthModal?: () => void;
  onOpenCategoryCardModal?: () => void;
}

export const BookmarkGrid: React.FC<BookmarkGridProps> = ({
  bookmarks,
  categories,
  activeCategoryName,
  searchKeyword,
  onOpenBookmark,
  onEditBookmark,
  onDeleteBookmark,
  onTogglePin,
  onAddNew,
  settings,
  searchTagFilter,
  onSelectTagFilter,
  isUnlocked = false,
  onOpenAuthModal,
  onOpenCategoryCardModal,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isDark = !!settings.darkMode;

  // Tag scrolling refs
  const tagsContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftStartRef = useRef(0);

  // Extract all unique tags
  const allTags = React.useMemo(() => {
    const tagsSet = new Set<string>();
    bookmarks.forEach((b) => {
      b.tags?.forEach((t) => tagsSet.add(t));
    });
    return Array.from(tagsSet);
  }, [bookmarks]);

  // Mouse wheel horizontal scroll on tags
  const handleTagsWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = tagsContainerRef.current;
    if (!el) return;
    if (e.deltaY !== 0) {
      el.scrollLeft += e.deltaY;
    }
  };

  // Mouse drag to scroll
  const handleMouseDown = (e: React.MouseEvent) => {
    const el = tagsContainerRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftStartRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = tagsContainerRef.current;
    if (!isDraggingRef.current || !el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    el.scrollLeft = scrollLeftStartRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  // Filter bookmarks by tag and in-site search keyword
  const displayedBookmarks = React.useMemo(() => {
    let list = bookmarks;
    if (searchTagFilter) {
      list = list.filter((b) => b.tags?.includes(searchTagFilter));
    }
    if (searchKeyword && searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.url.toLowerCase().includes(q) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          (b.tags && b.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    return list;
  }, [bookmarks, searchTagFilter, searchKeyword]);

  const handleCopyLink = (e: React.MouseEvent, bm: Bookmark) => {
    e.stopPropagation();
    navigator.clipboard.writeText(bm.url);
    setCopiedId(bm.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getCategoryName = (catId: string) => {
    return categories.find((c) => c.id === catId)?.name || '其它';
  };

  const currentCategory = categories.find((c) => c.name === activeCategoryName);

  return (
    <div className="w-full flex flex-col flex-1">
      {/* Category Header Row */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 mb-3 pb-3 border-b transition-colors ${
          isDark ? 'border-slate-800/80' : 'border-slate-200/50'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            {currentCategory && !searchKeyword && (
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                  isDark ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-100/80 text-sky-600'
                }`}
              >
                <IconRenderer name={currentCategory.iconName} className="w-4 h-4" />
              </div>
            )}
            <h2
              className={`text-lg sm:text-xl font-bold tracking-tight truncate ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {searchKeyword ? `搜索: "${searchKeyword}"` : activeCategoryName}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                isDark
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                  : 'bg-sky-100/70 text-sky-700 border border-sky-200/60'
              }`}
            >
              {displayedBookmarks.length} 个站点
            </span>
          </div>
          <p className={`text-xs mt-0.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {searchKeyword ? '实时站内搜索匹配结果，点击直接直达' : '点击卡片直达网址，按需快捷管理'}
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {onOpenCategoryCardModal && (
            <button
              id="btn-category-menu-header"
              type="button"
              onClick={onOpenCategoryCardModal}
              className={`flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold text-xs cursor-pointer shadow-xs active:scale-95 transition-all whitespace-nowrap ${
                isDark
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-sky-400 border-slate-700/80 shadow-xs'
                  : 'bg-white/80 hover:bg-white text-slate-700 hover:text-sky-600 border-slate-200/90 shadow-xs'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-sky-500" />
              <span>分类菜单</span>
            </button>
          )}

          <button
            id="btn-add-bookmark-header"
            onClick={onAddNew}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-bold shadow-md shadow-sky-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加网址</span>
          </button>
        </div>
      </div>

      {/* Full-width Tag Filter Strip (No scrollbars, no overlapping buttons) */}
      {allTags.length > 0 && (
        <div className="mb-4">
          <div
            ref={tagsContainerRef}
            onWheel={handleTagsWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUpOrLeave}
            onMouseLeave={handleMouseUpOrLeave}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 select-none cursor-grab active:cursor-grabbing"
          >
            <button
              type="button"
              onClick={() => onSelectTagFilter(null)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                searchTagFilter === null
                  ? isDark
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
                    : 'bg-slate-800 text-white shadow-xs'
                  : isDark
                  ? 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                  : 'bg-white/65 text-slate-600 hover:bg-white border border-white/80 shadow-xs'
              }`}
            >
              全部
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTagFilter(tag === searchTagFilter ? null : tag)}
                className={`px-2.5 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  searchTagFilter === tag
                    ? isDark
                      ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25 font-bold'
                      : 'bg-sky-500 text-white shadow-xs font-bold'
                    : isDark
                    ? 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                    : 'bg-white/65 text-slate-600 hover:bg-white border border-white/80 shadow-xs'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bookmarks Grid */}
      {displayedBookmarks.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
          <div
            className={`w-16 h-16 rounded-3xl border shadow-md flex items-center justify-center mb-4 ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                : 'bg-white/70 border-white/90 text-slate-400'
            }`}
          >
            <Globe className="w-8 h-8 text-sky-400" />
          </div>
          <h3 className={`text-base font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            该分类下暂无收藏
          </h3>
          <p className={`text-xs max-w-sm mb-5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            收纳你常用的网站，打造专属于你的亚克力效率工作台
          </p>
          <button
            onClick={onAddNew}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-md shadow-sky-500/20 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>立即添加网址</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 pb-12">
          {displayedBookmarks.map((bm) => {
            return (
              <div
                key={bm.id}
                id={`bookmark-card-${bm.id}`}
                onClick={() => onOpenBookmark(bm)}
                className={`group relative flex flex-col justify-between p-3.5 rounded-2xl transition-all duration-200 cursor-pointer select-none hover:-translate-y-1 hover:shadow-xl ${
                  isDark ? 'hover:border-slate-600/80' : 'hover:border-white'
                }`}
                style={{
                  backgroundColor: isDark
                    ? `rgba(30, 41, 59, ${Math.min(settings.cardOpacity + 0.15, 0.95)})`
                    : `rgba(255, 255, 255, ${settings.cardOpacity})`,
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: isDark
                    ? '1px solid rgba(255, 255, 255, 0.12)'
                    : '1px solid rgba(255, 255, 255, 0.75)',
                  boxShadow: isDark
                    ? '0 4px 20px -2px rgba(0, 0, 0, 0.35)'
                    : '0 4px 16px -2px rgba(15, 23, 42, 0.05)',
                }}
              >
                {/* Pinned Badge */}
                {bm.isPinned && (
                  <div className="absolute top-2.5 right-2.5 z-10 w-5 h-5 rounded-full bg-amber-400/90 text-amber-950 flex items-center justify-center shadow-xs">
                    <Pin className="w-2.5 h-2.5 fill-amber-950" />
                  </div>
                )}

                {/* Top: Icon + Title + URL */}
                <div>
                  <div className="flex items-start gap-3">
                    {/* Favicon Container */}
                    <div
                      className={`w-10 h-10 rounded-xl border shadow-xs flex items-center justify-center p-1.5 shrink-0 overflow-hidden group-hover:scale-105 transition-transform ${
                        isDark ? 'bg-slate-800/90 border-slate-700' : 'bg-white/90 border-white'
                      }`}
                    >
                      {bm.icon ? (
                        <img
                          src={bm.icon}
                          alt=""
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            try {
                              const parsed = new URL(bm.url);
                              if (!target.dataset.triedFallback) {
                                target.dataset.triedFallback = '1';
                                target.src = `${parsed.origin}/favicon.ico`;
                              } else if (target.dataset.triedFallback === '1') {
                                target.dataset.triedFallback = '2';
                                target.src = `https://icons.duckduckgo.com/ip3/${parsed.hostname}.ico`;
                              } else {
                                target.style.display = 'none';
                              }
                            } catch {
                              target.style.display = 'none';
                            }
                          }}
                        />
                      ) : (
                        <Globe className="w-5 h-5 text-sky-500" />
                      )}
                    </div>

                    {/* Title & Description */}
                    <div className="flex-1 min-w-0 pr-5">
                      <div className="flex items-center gap-1.5">
                        <h3
                          className={`text-sm font-bold truncate transition-colors ${
                            isDark
                              ? 'text-slate-100 group-hover:text-sky-400'
                              : 'text-slate-800 group-hover:text-sky-600'
                          }`}
                        >
                          {bm.title}
                        </h3>
                      </div>
                      <p
                        className={`text-xs line-clamp-2 mt-0.5 leading-relaxed ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {bm.description || bm.url}
                      </p>
                    </div>
                  </div>

                  {/* Tags / Category pill */}
                  <div className="flex flex-wrap items-center gap-1 mt-3">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-medium ${
                        isDark
                          ? 'bg-slate-800 text-slate-300 border border-slate-700/60'
                          : 'bg-slate-100/90 text-slate-600'
                      }`}
                    >
                      {getCategoryName(bm.categoryId)}
                    </span>
                    {bm.tags?.map((tag) => (
                      <span
                        key={tag}
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                          isDark
                            ? 'bg-sky-950/60 text-sky-300 border border-sky-800/40'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer: Action Buttons & Domain */}
                <div
                  className={`flex items-center justify-between mt-2.5 pt-2 border-t text-[11px] min-h-[30px] ${
                    isDark
                      ? 'border-slate-700/50 text-slate-400'
                      : 'border-slate-200/60 text-slate-400'
                  }`}
                >
                  {/* Website Domain Hostname */}
                  <span className={`text-[10px] truncate max-w-[120px] font-mono select-none ${
                    isDark ? 'text-slate-400/80' : 'text-slate-400'
                  }`}>
                    {(() => {
                      try {
                        return new URL(bm.url).hostname.replace(/^www\./, '');
                      } catch {
                        return '';
                      }
                    })()}
                  </span>

                  {/* Actions (Always visible when unlocked, resting subtle opacity when locked, brightens on hover) */}
                  <div
                    className={`flex items-center gap-1 transition-all touch-always-visible ${
                      isUnlocked
                        ? 'opacity-100'
                        : 'opacity-70 group-hover:opacity-100'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Copy Link */}
                    <button
                      type="button"
                      title="复制链接"
                      onClick={(e) => handleCopyLink(e, bm)}
                      className={`p-1.5 rounded-lg cursor-pointer transition-all active:scale-95 ${
                        copiedId === bm.id
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                          : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {copiedId === bm.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {/* Only show Pin, Edit, Delete if unlocked */}
                    {isUnlocked && (
                      <>
                        {/* Toggle Pin */}
                        <button
                          type="button"
                          title={bm.isPinned ? '取消置顶' : '置顶'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePin(bm);
                          }}
                          className={`p-1.5 rounded-lg cursor-pointer transition-all active:scale-95 ${
                            bm.isPinned
                              ? 'text-amber-400 bg-amber-400/15 hover:bg-amber-400/25'
                              : isDark
                              ? 'text-slate-400 hover:text-amber-400 hover:bg-slate-800'
                              : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                          }`}
                        >
                          <Pin className={`w-3.5 h-3.5 ${bm.isPinned ? 'fill-amber-400' : ''}`} />
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          title="编辑网址"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditBookmark(bm);
                          }}
                          className={`p-1.5 rounded-lg cursor-pointer transition-all active:scale-95 ${
                            isDark
                              ? 'text-sky-400 hover:text-sky-300 hover:bg-sky-500/20 bg-sky-500/10'
                              : 'text-sky-600 hover:text-sky-700 hover:bg-sky-50 bg-sky-50/80 border border-sky-200/50'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          title="删除网址"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteBookmark(bm.id);
                          }}
                          className={`p-1.5 rounded-lg text-rose-400 hover:text-rose-500 cursor-pointer transition-all active:scale-95 ${
                            isDark ? 'hover:bg-rose-500/20' : 'hover:bg-rose-50'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
