import React from 'react';
import { Category, AcrylicSettings } from '../types';
import { Layers, X, Plus, Lock, Check } from 'lucide-react';
import { IconRenderer } from './IconRenderer';

interface CategoryCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  bookmarkCounts: Record<string, number>;
  totalBookmarksCount: number;
  darkMode: boolean;
  onOpenCategoryManager?: () => void;
  settings?: AcrylicSettings;
  isUnlocked?: boolean;
}

export const CategoryCardModal: React.FC<CategoryCardModalProps> = ({
  isOpen,
  onClose,
  categories,
  selectedCategoryId,
  onSelectCategory,
  bookmarkCounts,
  totalBookmarksCount,
  darkMode,
  onOpenCategoryManager,
  isUnlocked = false,
}) => {
  if (!isOpen) return null;

  const visibleCategories = isUnlocked
    ? categories
    : categories.filter((c) => !c.isPrivate);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 transition-opacity animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl transition-all animate-in zoom-in-95 duration-200 border ${
          darkMode
            ? 'bg-slate-900/95 border-slate-700/80 text-slate-100 shadow-slate-950/50'
            : 'bg-white/95 border-white/90 text-slate-800 shadow-slate-900/10'
        }`}
        style={{
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            darkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-md shadow-sky-500/20 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">分类选择菜单</h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                点击卡片快速切换要浏览的收藏分类
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenCategoryManager && (
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all active:scale-95 border ${
                  darkMode
                    ? 'bg-slate-800/80 hover:bg-slate-700 text-sky-400 border-slate-700'
                    : 'bg-sky-50 hover:bg-sky-100 text-sky-600 border-sky-100'
                }`}
                title="管理/添加分类"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">管理</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
                darkMode
                  ? 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Cards Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-thin scrollbar-thumb-slate-300/40">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {/* All Bookmarks Card */}
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer active:scale-95 ${
                selectedCategoryId === 'all'
                  ? darkMode
                    ? 'bg-sky-500/20 border-sky-500/60 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/40'
                    : 'bg-sky-500/10 border-sky-400 shadow-md shadow-sky-500/10 ring-2 ring-sky-400/40'
                  : darkMode
                  ? 'bg-slate-800/60 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
                  : 'bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              {selectedCategoryId === 'all' && (
                <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                    selectedCategoryId === 'all'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : darkMode
                      ? 'bg-slate-700/80 text-sky-400'
                      : 'bg-white text-sky-600 shadow-xs border border-slate-200/50'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 pr-4">
                  <span className="block text-sm font-bold truncate">全部收藏</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/20">
                <span className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  包含所有网址
                </span>
                <span className="font-bold text-sky-500 tabular-nums">
                  {totalBookmarksCount}
                </span>
              </div>
            </button>

            {/* Individual Category Cards */}
            {visibleCategories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              const count = bookmarkCounts[cat.id] || 0;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer active:scale-95 ${
                    isSelected
                      ? darkMode
                        ? 'bg-sky-500/20 border-sky-500/60 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/40'
                        : 'bg-sky-500/10 border-sky-400 shadow-md shadow-sky-500/10 ring-2 ring-sky-400/40'
                      : darkMode
                      ? 'bg-slate-800/60 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
                      : 'bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 mb-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 shrink-0 ${
                        isSelected
                          ? 'bg-sky-500 text-white shadow-xs'
                          : darkMode
                          ? 'bg-slate-700/80 text-slate-300'
                          : 'bg-white text-slate-700 shadow-xs border border-slate-200/50'
                      }`}
                    >
                      <IconRenderer name={cat.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="flex items-center gap-1">
                        <span className="block text-sm font-bold truncate">{cat.name}</span>
                        {cat.isPrivate && (
                          <Lock className="w-3 h-3 text-amber-500 shrink-0" title="私密分类" />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/20">
                    <span className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      站点数量
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        isSelected ? 'text-sky-500' : darkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-5 py-3 border-t flex items-center justify-between text-xs shrink-0 ${
            darkMode ? 'border-slate-800 bg-slate-950/40 text-slate-400' : 'border-slate-100 bg-slate-50/60 text-slate-500'
          }`}
        >
          <span>共 {visibleCategories.length + 1} 个选择项</span>
          <button
            type="button"
            onClick={onClose}
            className="text-sky-500 hover:underline font-semibold cursor-pointer"
          >
            完成选择
          </button>
        </div>
      </div>
    </div>
  );
};
