import React, { useState, useRef, useEffect } from 'react';
import { Category } from '../types';
import { IconRenderer } from './IconRenderer';
import { ChevronDown, Check, Lock } from 'lucide-react';

interface CategorySelectProps {
  value: string;
  onChange: (categoryId: string) => void;
  categories: Category[];
  darkMode?: boolean;
}

export const CategorySelect: React.FC<CategorySelectProps> = ({
  value,
  onChange,
  categories,
  darkMode = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCategory = categories.find((c) => c.id === value) || categories[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Custom Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer select-none ${
          isOpen
            ? 'ring-2 ring-sky-500/40 border-sky-500'
            : darkMode
            ? 'border-slate-700 bg-slate-800/90 text-slate-100 hover:border-slate-600 hover:bg-slate-750'
            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              darkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-50 text-sky-600'
            }`}
          >
            <IconRenderer name={selectedCategory?.iconName || 'Folder'} className="w-3.5 h-3.5" />
          </div>
          <span className="truncate font-semibold text-xs">
            {selectedCategory?.name || '选择分类'}
          </span>
          {selectedCategory?.isPrivate && (
            <Lock className="w-3 h-3 text-amber-500 shrink-0" />
          )}
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 opacity-60 ml-2 ${
            isOpen ? 'rotate-180 text-sky-500' : ''
          }`}
        />
      </button>

      {/* Floating Custom Dropdown List */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl p-1.5 shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-150 max-h-56 overflow-y-auto scrollbar-thin ${
            darkMode ? 'bg-slate-900/95 border border-slate-750' : 'bg-white/98 border border-slate-200'
          }`}
          style={{
            backdropFilter: 'blur(24px)',
            boxShadow: darkMode
              ? '0 20px 40px -10px rgba(0, 0, 0, 0.7), 0 0 1px 1px rgba(255, 255, 255, 0.1)'
              : '0 20px 40px -10px rgba(15, 23, 42, 0.18), 0 0 1px 1px rgba(0, 0, 0, 0.05)',
          }}
        >
          {categories.map((c) => {
            const isSelected = c.id === (selectedCategory?.id || value);

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onChange(c.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? darkMode
                      ? 'bg-sky-500/20 text-sky-400 font-bold'
                      : 'bg-sky-50 text-sky-600 font-bold'
                    : darkMode
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? darkMode
                          ? 'bg-sky-500/30 text-sky-300'
                          : 'bg-sky-100 text-sky-600'
                        : darkMode
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <IconRenderer name={c.iconName} className="w-3.5 h-3.5" />
                  </div>
                  <span className="truncate">{c.name}</span>
                  {c.isPrivate && (
                    <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                  )}
                </div>

                {isSelected && (
                  <Check className="w-4 h-4 text-sky-500 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
