import React, { useState, useRef, useEffect } from 'react';
import { IconRenderer, CATEGORY_ICON_LIST, IconMeta } from './IconRenderer';
import { ChevronDown, X } from 'lucide-react';

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
  darkMode?: boolean;
  placement?: 'top' | 'bottom';
  compact?: boolean;
  showLabel?: boolean;
}

export const IconPicker: React.FC<IconPickerProps> = ({
  value,
  onChange,
  darkMode = false,
  placement = 'top',
  compact = false,
  showLabel = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredIcon, setHoveredIcon] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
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

  const activeMeta: IconMeta = CATEGORY_ICON_LIST.find((item) => item.name === value) || {
    name: value || 'Folder',
    label: '分类图标',
    group: 'common',
  };

  const previewMeta = hoveredIcon
    ? CATEGORY_ICON_LIST.find((item) => item.name === hoveredIcon)
    : activeMeta;

  return (
    <div className="relative inline-block" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 rounded-xl border transition-all cursor-pointer select-none ${
          compact ? 'p-1.5 text-xs' : 'px-2.5 py-1.5 text-xs'
        } ${
          isOpen
            ? 'ring-2 ring-sky-500/50 border-sky-500'
            : darkMode
            ? 'border-slate-700 bg-slate-800/90 text-slate-200 hover:border-slate-600 hover:bg-slate-750'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 shadow-2xs'
        }`}
        title="点击更换图标"
      >
        <div
          className={`flex items-center justify-center rounded-lg ${
            compact ? 'w-5 h-5' : 'w-6 h-6'
          } ${
            darkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-50 text-sky-600'
          }`}
        >
          <IconRenderer name={value} className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        </div>

        {showLabel && (
          <span className="font-semibold text-xs tracking-tight truncate max-w-[70px]">
            {activeMeta.label}
          </span>
        )}

        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 opacity-60 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Visual Icon Grid Popover */}
      {isOpen && (
        <div
          className={`absolute left-0 z-50 w-80 max-w-[90vw] rounded-2xl p-3 shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-150 ${
            placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
          style={{
            backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(20px)',
            border: darkMode ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(226, 232, 240, 0.95)',
            boxShadow: darkMode
              ? '0 20px 40px -10px rgba(0, 0, 0, 0.7), 0 0 1px 1px rgba(255, 255, 255, 0.1)'
              : '0 20px 40px -10px rgba(15, 23, 42, 0.18), 0 0 1px 1px rgba(0, 0, 0, 0.05)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/60 dark:border-slate-800">
            <span className={`text-[11px] font-bold ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              挑选分类图标
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Visual Grid: 6 columns x N rows with guaranteed no overflow jitter on hover */}
          <div className="grid grid-cols-6 gap-1.5 max-h-56 overflow-y-auto overflow-x-hidden p-1 pb-2 scrollbar-thin">
            {CATEGORY_ICON_LIST.map((item) => {
              const isSelected = item.name === value;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    onChange(item.name);
                    setIsOpen(false);
                  }}
                  onMouseEnter={() => setHoveredIcon(item.name)}
                  onMouseLeave={() => setHoveredIcon(null)}
                  className={`group relative flex items-center justify-center w-10 h-10 rounded-xl transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-500 text-white shadow-xs ring-2 ring-sky-500/50 z-10'
                      : darkMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                      : 'text-slate-600 hover:text-sky-600 hover:bg-sky-50/80'
                  }`}
                  title={`${item.label} (${item.name})`}
                >
                  <IconRenderer
                    name={item.name}
                    className="w-4 h-4 transition-transform duration-150 group-hover:scale-120"
                  />
                </button>
              );
            })}
          </div>

          {/* Bottom Live Preview / Semantic Name */}
          <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 truncate mr-2">
              <span>图标：</span>
              <span className="font-bold truncate text-sky-500">
                {previewMeta?.label || previewMeta?.name}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono shrink-0">
              {previewMeta?.name}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
