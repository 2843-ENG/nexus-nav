import React, { useState } from 'react';
import { Category } from '../types';
import { IconRenderer, AVAILABLE_CATEGORY_ICONS } from './IconRenderer';
import { Layers, Plus, Trash2, Edit2, Check, X, Lock } from 'lucide-react';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onAddCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  onUpdateCategory: (category: Category) => void;
  darkMode?: boolean;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  categories,
  onAddCategory,
  onDeleteCategory,
  onUpdateCategory,
  darkMode = false,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('Folder');
  const [newIsPrivate, setNewIsPrivate] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('Folder');
  const [editIsPrivate, setEditIsPrivate] = useState(false);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const newCategory: Category = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      iconName: selectedIcon,
      sortOrder: categories.length + 1,
      isPrivate: newIsPrivate,
    };

    onAddCategory(newCategory);
    setNewCatName('');
    setNewIsPrivate(false);
  };

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditIcon(cat.iconName);
    setEditIsPrivate(Boolean(cat.isPrivate));
  };

  const handleSaveEdit = (cat: Category) => {
    if (!editName.trim()) return;
    onUpdateCategory({
      ...cat,
      name: editName.trim(),
      iconName: editIcon,
      isPrivate: editIsPrivate,
    });
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-3xl p-4 sm:p-6 relative shadow-2xl transition-all max-h-[90vh] flex flex-col"
        style={{
          backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(24px)',
          border: darkMode ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: darkMode ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)' : '0 25px 50px -12px rgba(15, 23, 42, 0.15)',
        }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              darkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-500/10 text-sky-600'
            }`}>
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                分类导航管理
              </h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                添加自定义分类并挑选个性化图标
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

        {/* Existing Categories List */}
        <div className="flex-1 overflow-y-auto my-4 space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-300/40">
          <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            当前分类 ({categories.length})
          </label>
          {categories.map((cat) => {
            const isEditing = editingId === cat.id;

            return (
              <div
                key={cat.id}
                className={`flex items-center justify-between p-2.5 rounded-2xl border transition-colors ${
                  darkMode
                    ? 'bg-slate-850/60 border-slate-750 hover:bg-slate-800'
                    : 'bg-slate-50/80 border-slate-200/60 hover:bg-slate-100/80'
                }`}
              >
                {isEditing ? (
                  <div className="flex flex-col gap-2 flex-1 mr-2">
                    <div className="flex items-center gap-2">
                      <select
                        value={editIcon}
                        onChange={(e) => setEditIcon(e.target.value)}
                        className={`px-2 py-1 text-xs rounded-lg border ${
                          darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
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
                        className={`flex-1 px-2.5 py-1 text-xs rounded-lg border font-medium ${
                          darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-300 bg-white text-slate-800'
                        }`}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(cat)}
                        className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <label className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${darkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                      <input
                        type="checkbox"
                        checked={editIsPrivate}
                        onChange={(e) => setEditIsPrivate(e.target.checked)}
                        className="rounded text-amber-500 accent-amber-500 cursor-pointer"
                      />
                      <Lock className="w-3 h-3" />
                      <span>设置为仅登录可见 (隐藏分类)</span>
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center shadow-2xs ${
                      darkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                    }`}>
                      <IconRenderer name={cat.iconName} className="w-3.5 h-3.5" />
                    </div>
                    <span className={`text-xs font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {cat.name}
                    </span>
                    {cat.isPrivate && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 border ${
                          darkMode
                            ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                        title="仅登录或输入解锁密码可见"
                      >
                        <Lock className="w-2.5 h-2.5" />
                        登录可见
                      </span>
                    )}
                  </div>
                )}

                {!isEditing && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(cat)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        darkMode ? 'text-slate-400 hover:text-sky-400 hover:bg-slate-750' : 'text-slate-400 hover:text-sky-600 hover:bg-white'
                      }`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`确定删除分类「${cat.name}」吗？属于该分类的书签将不会被连带彻底删除。`)) {
                            onDeleteCategory(cat.id);
                          }
                        }}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          darkMode ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-750' : 'text-slate-400 hover:text-rose-600 hover:bg-white'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Create New Category Form */}
        <form onSubmit={handleCreate} className={`pt-4 border-t shrink-0 space-y-2.5 ${darkMode ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <label className={`block text-xs font-bold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
            添加新分类
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Icon Picker preview */}
            <div className="flex items-center gap-2">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sky-500 shrink-0 ${
                darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
              }`}>
                <IconRenderer name={selectedIcon} className="w-4 h-4" />
              </div>
              <select
                value={selectedIcon}
                onChange={(e) => setSelectedIcon(e.target.value)}
                className={`px-2.5 py-2 text-xs rounded-xl border cursor-pointer ${
                  darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic} 图标
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="分类名称 (如：私密资源)"
              className={`flex-1 px-3 py-2 text-xs rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-500'
                  : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
              }`}
            />

            <button
              type="submit"
              className="flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>添加</span>
            </button>
          </div>

          <label className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none ${darkMode ? 'text-amber-400' : 'text-amber-600'}`}>
            <input
              type="checkbox"
              checked={newIsPrivate}
              onChange={(e) => setNewIsPrivate(e.target.checked)}
              className="rounded text-amber-500 accent-amber-500 cursor-pointer"
            />
            <Lock className="w-3.5 h-3.5" />
            <span>分类设置为登录可见 (未输入密码的访客将被隐蔽)</span>
          </label>
        </form>

        {/* Footer */}
        <div className={`mt-4 pt-3 border-t flex justify-end shrink-0 ${darkMode ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
