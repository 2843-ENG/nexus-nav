import React, { useState, useRef, useEffect } from 'react';
import { Bookmark } from '../types';
import { Search, ExternalLink, ArrowRight, X, Sparkles } from 'lucide-react';

interface SearchBarProps {
  searchKeyword: string;
  onSearchChange: (keyword: string) => void;
  bookmarks: Bookmark[];
  onOpenBookmark: (bookmark: Bookmark) => void;
  acrylicOpacity: number;
  isDarkMode?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchKeyword,
  onSearchChange,
  bookmarks,
  onOpenBookmark,
  acrylicOpacity,
  isDarkMode = false,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [matchingBookmarks, setMatchingBookmarks] = useState<Bookmark[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter local bookmarks on query
  useEffect(() => {
    if (!searchKeyword.trim()) {
      setMatchingBookmarks([]);
      return;
    }
    const q = searchKeyword.toLowerCase().trim();
    const matches = bookmarks.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q)) ||
        (b.tags && b.tags.some((t) => t.toLowerCase().includes(q)))
    ).slice(0, 6);
    setMatchingBookmarks(matches);
  }, [searchKeyword, bookmarks]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchKeyword.trim()) return;

    // 1. If we have local matching bookmarks, open the top match
    if (matchingBookmarks.length > 0) {
      onOpenBookmark(matchingBookmarks[0]);
      onSearchChange('');
      setIsFocused(false);
      return;
    }

    // 2. If query looks like a direct URL, open it directly
    const trimmed = searchKeyword.trim();
    if (/^https?:\/\//i.test(trimmed) || (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed) && !trimmed.includes(' '))) {
      const url = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
      window.open(url, '_blank');
      onSearchChange('');
      setIsFocused(false);
    }
  };

  const handleClear = () => {
    onSearchChange('');
    setMatchingBookmarks([]);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl mx-auto z-30">
      <form
        onSubmit={handleSearchSubmit}
        className={`flex items-center w-full px-3.5 py-2.5 rounded-2xl transition-all duration-300 ${
          isFocused
            ? 'ring-2 ring-sky-500/50 shadow-xl shadow-sky-500/10'
            : 'hover:shadow-md'
        }`}
        style={{
          backgroundColor: isDarkMode
            ? `rgba(30, 41, 59, ${Math.min(acrylicOpacity + 0.15, 0.95)})`
            : `rgba(255, 255, 255, ${Math.min(acrylicOpacity + 0.12, 0.95)})`,
          border: isDarkMode
            ? '1px solid rgba(255, 255, 255, 0.15)'
            : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: isDarkMode
            ? '0 4px 20px -2px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.08) inset'
            : '0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(255, 255, 255, 0.5) inset',
        }}
      >
        {/* In-Site Search Icon */}
        <Search className="w-4 h-4 text-sky-500 mr-2 shrink-0" />

        {/* Search Input */}
        <input
          ref={inputRef}
          id="in-site-search-input"
          type="text"
          value={searchKeyword}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder="搜索站内书签、分类或标签..."
          className={`flex-1 px-1 py-0.5 text-sm bg-transparent outline-none font-normal ${
            isDarkMode ? 'text-slate-100 placeholder-slate-400' : 'text-slate-800 placeholder-slate-400'
          }`}
        />

        {/* Right action: Clear button */}
        <div className="flex items-center gap-1.5 pr-0.5">
          {searchKeyword ? (
            <button
              type="button"
              id="clear-search-btn"
              onClick={handleClear}
              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                isDarkMode
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/70'
              }`}
              title="清空搜索"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </form>

      {/* Instant Local Bookmarks Matching Dropdown */}
      {isFocused && matchingBookmarks.length > 0 && (
        <div
          className={`absolute top-full left-0 right-0 mt-2 rounded-2xl backdrop-blur-2xl border shadow-2xl p-2 z-40 animate-in fade-in slide-in-from-top-2 duration-200 ${
            isDarkMode
              ? 'bg-slate-900/95 border-slate-700/80 shadow-black/50'
              : 'bg-white/95 border-white/80'
          }`}
        >
          <div className="px-3 py-1 text-[11px] font-bold text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              站内匹配书签 ({matchingBookmarks.length})
            </span>
            <span className="text-[10px] font-normal">点击或按回车直达</span>
          </div>
          <div className="space-y-1 mt-1">
            {matchingBookmarks.map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => {
                  onOpenBookmark(bm);
                  onSearchChange('');
                  setIsFocused(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors cursor-pointer group ${
                  isDarkMode ? 'hover:bg-slate-800/80' : 'hover:bg-sky-50/80'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden ${
                      isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200/80'
                    }`}
                  >
                    {bm.icon ? (
                      <img
                        src={bm.icon}
                        alt=""
                        className="w-4 h-4 object-contain"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div className="truncate">
                    <div
                      className={`text-xs font-semibold truncate ${
                        isDarkMode
                          ? 'text-slate-200 group-hover:text-sky-400'
                          : 'text-slate-800 group-hover:text-sky-600'
                      }`}
                    >
                      {bm.title}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {bm.url}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-400 shrink-0 ml-2" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
