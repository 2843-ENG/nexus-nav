import React, { useState, useEffect } from 'react';
import { Bookmark, Category } from '../types';
import { Bookmark as BookmarkIcon, Globe, X, Pin, Sparkles } from 'lucide-react';
import { CategorySelect } from './CategorySelect';

interface BookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookmark: Bookmark) => void;
  categories: Category[];
  initialBookmark?: Bookmark | null;
  defaultCategoryId?: string;
  darkMode?: boolean;
}

export const BookmarkModal: React.FC<BookmarkModalProps> = ({
  isOpen,
  onClose,
  onSave,
  categories,
  initialBookmark,
  defaultCategoryId,
  darkMode = false,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [icon, setIcon] = useState('');
  const [tagsStr, setTagsStr] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    if (initialBookmark) {
      setTitle(initialBookmark.title);
      setUrl(initialBookmark.url);
      setDescription(initialBookmark.description || '');
      setCategoryId(initialBookmark.categoryId);
      setIcon(initialBookmark.icon || '');
      setTagsStr(initialBookmark.tags?.join(', ') || '');
      setIsPinned(Boolean(initialBookmark.isPinned));
    } else {
      setTitle('');
      setUrl('');
      setDescription('');
      setCategoryId(defaultCategoryId && defaultCategoryId !== 'all' ? defaultCategoryId : (categories[0]?.id || 'fav'));
      setIcon('');
      setTagsStr('');
      setIsPinned(false);
    }
  }, [initialBookmark, defaultCategoryId, categories, isOpen]);

  if (!isOpen) return null;

  // Auto-fetch favicon and suggest title from URL without Google prefix
  const handleUrlBlur = () => {
    if (!url.trim()) return;

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
      setUrl(formattedUrl);
    }

    try {
      const parsed = new URL(formattedUrl);
      const hostname = parsed.hostname;
      const siteOrigin = parsed.origin;

      // 1. Direct website origin favicon! Strictly zero Google prefix
      if (!icon) {
        setIcon(`${siteOrigin}/favicon.ico`);
      }
      if (!title) {
        const cleanHost = hostname.replace(/^www\./, '').split('.')[0];
        setTitle(cleanHost.charAt(0).toUpperCase() + cleanHost.slice(1));
      }
    } catch {
      // Ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !title.trim()) return;

    let formattedUrl = url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    const tags = tagsStr
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    let defaultIcon = '';
    try {
      defaultIcon = `${new URL(formattedUrl).origin}/favicon.ico`;
    } catch {
      defaultIcon = '';
    }

    const bookmarkData: Bookmark = {
      id: initialBookmark ? initialBookmark.id : `bm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: title.trim(),
      url: formattedUrl,
      description: description.trim(),
      categoryId: categoryId || categories[0]?.id || 'fav',
      icon: icon.trim() || defaultIcon,
      isPinned,
      clicks: initialBookmark ? initialBookmark.clicks : 0,
      tags,
      createdAt: initialBookmark ? initialBookmark.createdAt : Date.now(),
    };

    onSave(bookmarkData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-3xl p-4 sm:p-6 relative shadow-2xl transition-all max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(24px)',
          border: darkMode ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: darkMode ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)' : '0 25px 50px -12px rgba(15, 23, 42, 0.15)',
        }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${darkMode ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              darkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-500/10 text-sky-600'
            }`}>
              <BookmarkIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                {initialBookmark ? '编辑网址收藏' : '添加新的网址'}
              </h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                输入网址将自动智能提取站点图标
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              darkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 my-4">
          {/* URL Input */}
          <div>
            <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              网站链接 (URL) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={handleUrlBlur}
                placeholder="https://example.com 或 github.com"
                className={`w-full pl-10 pr-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 font-medium ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>
          </div>

          {/* Title and Category Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                网站标题 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：GitHub"
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 font-medium ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                所属分类
              </label>
              <CategorySelect
                value={categoryId}
                onChange={setCategoryId}
                categories={categories}
                darkMode={darkMode}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              网站简短介绍 (可选)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="一句话介绍网站特色或功能"
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                darkMode
                  ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                  : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
              }`}
            />
          </div>

          {/* Custom Icon URL */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`text-xs font-bold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                自定义图标链接 (URL)
              </label>
              {icon && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">实时预览:</span>
                  <div className="w-5 h-5 rounded-md border flex items-center justify-center p-0.5 bg-slate-100 dark:bg-slate-800 dark:border-slate-700 overflow-hidden">
                    <img
                      src={icon}
                      alt=""
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="默认从站点自身原生提取 (如: https://example.com/favicon.ico)"
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 font-mono ${
                darkMode
                  ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                  : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
              }`}
            />

            {/* Quick helper action pills - ZERO Google prefix */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">
              <span className="text-slate-400 text-[10px]">一键填充:</span>
              <button
                type="button"
                onClick={() => {
                  try {
                    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
                    setIcon(`${parsed.origin}/favicon.ico`);
                  } catch {
                    // ignore
                  }
                }}
                className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-sky-400 hover:border-sky-500/50'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-sky-600 hover:border-sky-300'
                }`}
                title="直接采用该网站原生 /favicon.ico，不依赖任何第三方"
              >
                网站原生 /favicon.ico
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
                    setIcon(`https://icons.duckduckgo.com/ip3/${parsed.hostname}.ico`);
                  } catch {
                    // ignore
                  }
                }}
                className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-sky-400 hover:border-sky-500/50'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-sky-600 hover:border-sky-300'
                }`}
                title="采用免翻高速公共源，绝无 Google 封锁"
              >
                免翻公共源
              </button>
              {icon && (
                <button
                  type="button"
                  onClick={() => setIcon('')}
                  className="px-2 py-0.5 rounded-lg text-[10px] text-slate-400 hover:text-rose-500 transition-colors cursor-pointer ml-auto"
                >
                  清空
                </button>
              )}
            </div>
          </div>

          {/* Tags & Pin Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                标签 (逗号或空格分隔)
              </label>
              <input
                type="text"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
                placeholder="技术, 开源, 常用"
                className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                    : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>

            <div className="pt-5">
              <label className={`flex items-center gap-2 text-xs font-bold cursor-pointer select-none ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded text-sky-600 accent-sky-600 cursor-pointer"
                />
                <span className="flex items-center gap-1">
                  <Pin className="w-3.5 h-3.5 text-amber-500" />
                  置顶显示在分类前列
                </span>
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className={`mt-6 pt-4 border-t flex items-center justify-end gap-2.5 ${darkMode ? 'border-slate-800' : 'border-slate-200/60'}`}>
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                darkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-md shadow-sky-500/20 active:scale-95 transition-all cursor-pointer"
            >
              保存网址
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
