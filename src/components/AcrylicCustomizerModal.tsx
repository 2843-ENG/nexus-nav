import React from 'react';
import { AcrylicSettings } from '../types';
import { Sliders, Eye, Sparkles, X, RotateCcw, Sun, Moon, Smartphone } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../data/defaultData';

interface AcrylicCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AcrylicSettings;
  onUpdateSettings: (newSettings: Partial<AcrylicSettings>) => void;
}

export const AcrylicCustomizerModal: React.FC<AcrylicCustomizerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}) => {
  if (!isOpen) return null;

  const isDark = !!settings.darkMode;
  const currentThemeMode = settings.themeMode || (settings.darkMode ? 'dark' : 'system');
  const isSystemDark = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-3xl p-4 sm:p-6 relative shadow-2xl transition-all max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(24px)',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)' : '0 25px 50px -12px rgba(15, 23, 42, 0.15)',
        }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-500/10 text-indigo-600'
            }`}>
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                亚克力玻璃调节
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                定制主题色彩、透明度与磨砂折射质感
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Color Theme Selector: Light vs Dark vs System Auto */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              色彩模式 (Theme Mode)
            </label>
            <span className={`text-[11px] px-2 py-0.5 rounded-md ${
              isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
            }`}>
              {currentThemeMode === 'system' ? `跟随系统 (${isSystemDark ? '当前暗色' : '当前浅色'})` : currentThemeMode === 'dark' ? '手动深色' : '手动浅色'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ themeMode: 'light', darkMode: false })}
              className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                currentThemeMode === 'light'
                  ? 'bg-sky-500 text-white border-sky-400 shadow-md shadow-sky-500/20'
                  : isDark
                  ? 'bg-slate-800/80 text-slate-400 border-slate-700 hover:bg-slate-800 hover:text-slate-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>浅色模式</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ themeMode: 'dark', darkMode: true })}
              className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                currentThemeMode === 'dark'
                  ? 'bg-sky-500 text-white border-sky-400 shadow-md shadow-sky-500/20'
                  : isDark
                  ? 'bg-slate-800/80 text-slate-400 border-slate-700 hover:bg-slate-800 hover:text-slate-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>深色模式</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ themeMode: 'system', darkMode: isSystemDark })}
              className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                currentThemeMode === 'system'
                  ? 'bg-sky-500 text-white border-sky-400 shadow-md shadow-sky-500/20'
                  : isDark
                  ? 'bg-slate-800/80 text-slate-400 border-slate-700 hover:bg-slate-800 hover:text-slate-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="自动检测系统/手机暗色模式设置"
            >
              <Smartphone className="w-4 h-4" />
              <span>跟随系统</span>
            </button>
          </div>
        </div>

        {/* Live Preview Box */}
        <div className={`my-4 p-3.5 rounded-2xl flex items-center justify-center relative overflow-hidden border ${
          isDark
            ? 'bg-slate-900 border-slate-800'
            : 'bg-gradient-to-r from-amber-100 via-sky-100 to-indigo-100 border-slate-200/50'
        }`}>
          <div
            className="px-5 py-3 rounded-xl flex items-center gap-3 transition-all duration-150"
            style={{
              backgroundColor: isDark
                ? `rgba(30, 41, 59, ${settings.opacity})`
                : `rgba(255, 255, 255, ${settings.opacity})`,
              backdropFilter: `blur(${settings.blur}px)`,
              border: isDark
                ? `1px solid rgba(255, 255, 255, 0.15)`
                : `1px solid rgba(255, 255, 255, ${settings.borderStrength + 0.3})`,
              boxShadow: isDark
                ? '0 8px 24px -4px rgba(0, 0, 0, 0.4)'
                : '0 8px 24px -4px rgba(15, 23, 42, 0.08)',
            }}
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <div className={`text-xs font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              当前亚克力质感预览 (透明度 {Math.round(settings.opacity * 100)}%)
            </div>
          </div>
        </div>

        {/* Sliders List */}
        <div className="space-y-3.5">
          {/* 1. Panel Opacity */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                背板透明度 (Opacity)
              </label>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                isDark ? 'text-indigo-300 bg-indigo-950/80 border border-indigo-850' : 'text-indigo-600 bg-indigo-50'
              }`}>
                {Math.round(settings.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="0.95"
              step="0.01"
              value={settings.opacity}
              onChange={(e) => onUpdateSettings({ opacity: parseFloat(e.target.value) })}
              className="w-full accent-indigo-500 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>更通透 (20%)</span>
              <span>更浓郁 (95%)</span>
            </div>
          </div>

          {/* 2. Backdrop Blur */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                毛玻璃虚化度 (Blur)
              </label>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                isDark ? 'text-indigo-300 bg-indigo-950/80 border border-indigo-850' : 'text-indigo-600 bg-indigo-50'
              }`}>
                {settings.blur} px
              </span>
            </div>
            <input
              type="range"
              min="4"
              max="32"
              step="1"
              value={settings.blur}
              onChange={(e) => onUpdateSettings({ blur: parseInt(e.target.value) })}
              className="w-full accent-indigo-500 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
          </div>

          {/* 3. Card Opacity */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                网址卡片透明度
              </label>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                isDark ? 'text-indigo-300 bg-indigo-950/80 border border-indigo-850' : 'text-indigo-600 bg-indigo-50'
              }`}>
                {Math.round(settings.cardOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.3"
              max="0.95"
              step="0.01"
              value={settings.cardOpacity}
              onChange={(e) => onUpdateSettings({ cardOpacity: parseFloat(e.target.value) })}
              className="w-full accent-indigo-500 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className={`mt-5 pt-3.5 border-t flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <button
            type="button"
            onClick={() => {
              onUpdateSettings({
                opacity: DEFAULT_SETTINGS.opacity,
                blur: DEFAULT_SETTINGS.blur,
                cardOpacity: DEFAULT_SETTINGS.cardOpacity,
                borderStrength: DEFAULT_SETTINGS.borderStrength,
              });
            }}
            className={`flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>恢复默认</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
          >
            完成调节
          </button>
        </div>
      </div>
    </div>
  );
};
