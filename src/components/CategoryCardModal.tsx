import React, { useState } from 'react';
import { Category, AcrylicSettings } from '../types';
import {
  Layers,
  X,
  Plus,
  Lock,
  Check,
  Trash2,
  Edit2,
  Settings2,
  CheckCircle2,
  FolderPlus,
} from 'lucide-react';
import { IconRenderer, AVAILABLE_CATEGORY_ICONS } from './IconRenderer';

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
  onDeleteCategory?: (id: string) => void;
  onAddCategory?: (category: Category) => void;
  onUpdateCategory?: (category: Category) => void;
  onOpenAuthModal?: () => void;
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
  settings,
  isUnlocked = false,
  onDeleteCategory,
  onAddCategory,
  onUpdateCategory,
  onOpenAuthModal,
}) => {
  const [isManageMode, setIsManageMode] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Folder');
  const [newCatPrivate, setNewCatPrivate] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('Folder');
  const [editPrivate, setEditPrivate] = useState(false);

  if (!isOpen) return null;

  const visibleCategories = isUnlocked
    ? categories
    : categories.filter((c) => !c.isPrivate);

  const handleToggleManageMode = () => {
    if (!isManageMode && !isUnlocked && settings?.adminPassword) {
      onOpenAuthModal?.();
      return;
    }
    setIsManageMode(!isManageMode);
  };

  const handleDelete = (cat: Category, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUnlocked && settings?.adminPassword) {
      onOpenAuthModal?.();
      return;
    }

    if (categories.length <= 1) {
      alert('至少需要保留一个分类，无法删除唯一的分类。');
      return;
    }

    const count = bookmarkCounts[cat.id] || 0;
    const confirmMsg =
      count > 0
        ? `确定删除分类「${cat.name}」吗？\n该分类下的 ${count} 个站点将被安全转入默认分类，不会丢失。`
        : `确定删除分类「${cat.name}」吗？`;

    if (window.confirm(confirmMsg)) {
      onDeleteCategory?.(cat.id);
    }
  };

  const handleStartEdit = (cat: Category, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUnlocked && settings?.adminPassword) {
      onOpenAuthModal?.();
      return;
    }
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditIcon(cat.iconName);
    setEditPrivate(Boolean(cat.isPrivate));
  };

  const handleSaveEdit = (cat: Category, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!editName.trim()) return;

    onUpdateCategory?.({
      ...cat,
      name: editName.trim(),
      iconName: editIcon,
      isPrivate: editPrivate,
    });
    setEditingId(null);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const newCategory: Category = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      iconName: newCatIcon,
      sortOrder: categories.length + 1,
      isPrivate: newCatPrivate,
    };

    onAddCategory?.(newCategory);
    setNewCatName('');
    setIsAddingNew(false);
    setNewCatPrivate(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 transition-opacity animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl transition-all animate-in zoom-in-95 duration-200 border ${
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
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">分类选择与管理</h3>
                {isManageMode && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse">
                    管理模式中
                  </span>
                )}
              </div>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isManageMode
                  ? '点击红色垃圾桶直接删除分类，点击笔图标可重命名'
                  : '点击卡片切换浏览，或点击右上角「管理」进行删除'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Add Button */}
            <button
              id="btn-category-modal-add"
              type="button"
              onClick={() => {
                if (!isUnlocked && settings?.adminPassword) {
                  onOpenAuthModal?.();
                  return;
                }
                setIsAddingNew(!isAddingNew);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all active:scale-95 border ${
                isAddingNew
                  ? 'bg-sky-500 text-white border-sky-600 shadow-xs'
                  : darkMode
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-sky-400 border-slate-700'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-600 border-sky-200'
              }`}
              title="新建分类"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">新增</span>
            </button>

            {/* Manage Mode Toggle Button */}
            <button
              id="btn-category-modal-manage"
              type="button"
              onClick={handleToggleManageMode}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all active:scale-95 border ${
                isManageMode
                  ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                  : darkMode
                  ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title={isManageMode ? '完成管理' : '进入管理模式 (可删除分类)'}
            >
              {isManageMode ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>完成</span>
                </>
              ) : (
                <>
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>管理</span>
                </>
              )}
            </button>

            {/* Close Modal */}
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

        {/* Add New Category Panel */}
        {isAddingNew && (
          <form
            onSubmit={handleCreateCategory}
            className={`p-4 border-b shrink-0 space-y-3 transition-all animate-in slide-in-from-top-2 duration-200 ${
              darkMode ? 'bg-slate-850 border-slate-800' : 'bg-sky-50/80 border-sky-100'
            }`}
          >
            {/* Header label & close */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <FolderPlus className="w-4 h-4 text-sky-500" />
                <span className={`text-xs font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  添加新分类
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingNew(false)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  darkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
                }`}
                title="取消添加"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Input Row: Icon selector + Category name */}
            <div className="flex items-center gap-2.5">
              {/* Icon selector with visual icon preview */}
              <div className="relative shrink-0">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sky-500 shrink-0 pointer-events-none transition-colors ${
                    darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 shadow-2xs'
                  }`}
                >
                  <IconRenderer name={newCatIcon} className="w-4 h-4" />
                </div>
                <select
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  title="选择分类图标"
                >
                  {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>

              {/* Name input */}
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="输入新分类名称 (例如: 影音娱乐、开发资源)..."
                className={`flex-1 min-w-0 px-3.5 py-2 text-xs sm:text-sm rounded-xl border font-medium outline-hidden focus:ring-2 focus:ring-sky-500 transition-all ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-500 focus:border-sky-500'
                    : 'border-slate-300 bg-white text-slate-800 placeholder-slate-400 shadow-2xs focus:border-sky-500'
                }`}
                autoFocus
              />
            </div>

            {/* Controls Row: Privacy checkbox on left, Action buttons on right */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-dashed border-slate-200/50 dark:border-slate-800">
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newCatPrivate}
                  onChange={(e) => setNewCatPrivate(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-500 accent-amber-500 cursor-pointer"
                />
                <div className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-500" />
                  <span className={`text-xs font-semibold ${darkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                    仅登录可见
                  </span>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    darkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
                  }`}
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!newCatName.trim()}
                  className="px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  保存新增
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Category Cards Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-thin scrollbar-thumb-slate-300/40">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {/* All Bookmarks Card */}
            <button
              type="button"
              onClick={() => {
                if (!isManageMode) {
                  onSelectCategory('all');
                  onClose();
                }
              }}
              className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all duration-200 ${
                isManageMode ? 'cursor-default opacity-85' : 'cursor-pointer active:scale-95'
              } ${
                selectedCategoryId === 'all'
                  ? darkMode
                    ? 'bg-sky-500/20 border-sky-500/60 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/40'
                    : 'bg-sky-500/10 border-sky-400 shadow-md shadow-sky-500/10 ring-2 ring-sky-400/40'
                  : darkMode
                  ? 'bg-slate-800/60 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
                  : 'bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              {selectedCategoryId === 'all' && !isManageMode && (
                <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 shrink-0 ${
                    selectedCategoryId === 'all'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : darkMode
                      ? 'bg-slate-700/80 text-sky-400'
                      : 'bg-white text-sky-600 shadow-xs border border-slate-200/50'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">全部收藏</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/20">
                <span className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  系统总览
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
              const isEditingThis = editingId === cat.id;

              if (isEditingThis) {
                return (
                  <div
                    key={cat.id}
                    className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 ${
                      darkMode ? 'bg-slate-800 border-sky-500/50' : 'bg-white border-sky-400 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <select
                        value={editIcon}
                        onChange={(e) => setEditIcon(e.target.value)}
                        className={`p-1 text-xs rounded-lg border ${
                          darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                      >
                        {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={`flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border font-bold ${
                          darkMode ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                        autoFocus
                      />
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editPrivate}
                        onChange={(e) => setEditPrivate(e.target.checked)}
                        className="rounded accent-amber-500"
                      />
                      <Lock className="w-3 h-3 text-amber-500" />
                      <span className={darkMode ? 'text-amber-400' : 'text-amber-600'}>登录可见</span>
                    </label>
                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-200/20">
                      <button
                        type="button"
                        onClick={(e) => handleSaveEdit(cat, e)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        确定
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          darkMode ? 'text-slate-400 hover:bg-slate-700' : 'text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        取消
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={cat.id}
                  onClick={() => {
                    if (!isManageMode) {
                      onSelectCategory(cat.id);
                      onClose();
                    }
                  }}
                  className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border text-left transition-all duration-200 ${
                    isManageMode ? 'cursor-default' : 'cursor-pointer active:scale-95'
                  } ${
                    isSelected && !isManageMode
                      ? darkMode
                        ? 'bg-sky-500/20 border-sky-500/60 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/40'
                        : 'bg-sky-500/10 border-sky-400 shadow-md shadow-sky-500/10 ring-2 ring-sky-400/40'
                      : darkMode
                      ? 'bg-slate-800/60 border-slate-700/70 hover:bg-slate-800 hover:border-slate-600'
                      : 'bg-slate-50/80 border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {/* Selected Badge (when in normal selection mode) */}
                  {isSelected && !isManageMode && (
                    <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xs">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}

                  {/* Desktop hover actions (non-intrusive on desktop only) */}
                  {!isManageMode && (
                    <div className="absolute top-2 right-2 hidden sm:flex items-center gap-1 z-10">
                      <button
                        type="button"
                        onClick={(e) => handleDelete(cat, e)}
                        title={`删除分类「${cat.name}」`}
                        className={`w-6 h-6 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer ${
                          darkMode
                            ? 'bg-slate-700/80 hover:bg-rose-500 text-slate-300 hover:text-white'
                            : 'bg-white/90 hover:bg-rose-500 text-slate-500 hover:text-white shadow-xs'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-2 min-w-0">
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 shrink-0 ${
                        isSelected && !isManageMode
                          ? 'bg-sky-500 text-white shadow-xs'
                          : darkMode
                          ? 'bg-slate-700/80 text-slate-300'
                          : 'bg-white text-slate-700 shadow-xs border border-slate-200/50'
                      }`}
                    >
                      <IconRenderer name={cat.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 whitespace-normal break-all leading-tight">
                          {cat.name}
                        </span>
                        {cat.isPrivate && (
                          <Lock className="w-3 h-3 text-amber-500 shrink-0" title="私密分类" />
                        )}
                      </div>
                    </div>
                  </div>

                  {isManageMode ? (
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/20 text-xs gap-1">
                      <span className={`text-[11px] font-semibold tabular-nums ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {count} 个站点
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleStartEdit(cat, e)}
                          title="编辑分类名称"
                          className="px-1.5 py-0.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-500 hover:text-white text-[11px] font-bold flex items-center gap-0.5 cursor-pointer active:scale-95 transition-colors"
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                          <span>改名</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(cat, e)}
                          title={`删除分类「${cat.name}」`}
                          className="px-1.5 py-0.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold flex items-center gap-0.5 cursor-pointer active:scale-95 shadow-xs transition-colors"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  ) : (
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
                  )}
                </div>
              );
            })}

            {/* Quick Add Card at the bottom of grid */}
            <button
              type="button"
              onClick={() => {
                if (!isUnlocked && settings?.adminPassword) {
                  onOpenAuthModal?.();
                  return;
                }
                setIsAddingNew(true);
              }}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer active:scale-95 min-h-[90px] ${
                darkMode
                  ? 'border-slate-800 hover:border-sky-500/50 hover:bg-slate-850/50 text-slate-400 hover:text-sky-400'
                  : 'border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-slate-500 hover:text-sky-600'
              }`}
            >
              <FolderPlus className="w-5 h-5 mb-1" />
              <span className="text-xs font-bold">新建分类</span>
            </button>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-5 py-3 border-t flex items-center justify-between text-xs shrink-0 ${
            darkMode ? 'border-slate-800 bg-slate-950/40 text-slate-400' : 'border-slate-100 bg-slate-50/60 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span>共 {visibleCategories.length} 个分类</span>
            {isManageMode && (
              <span className="text-rose-400 font-medium">
                • 随时点击红色垃圾桶可快速删除
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-sky-500 hover:underline font-semibold cursor-pointer"
          >
            完成关闭
          </button>
        </div>
      </div>
    </div>
  );
};
