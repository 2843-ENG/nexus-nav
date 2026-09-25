import React, { useState, useRef } from 'react';
import { AcrylicSettings } from '../types';
import { WALLPAPER_PRESETS } from '../data/wallpapers';
import { 
  Image as ImageIcon, 
  Upload, 
  Link as LinkIcon, 
  Check, 
  X, 
  Shuffle, 
  Sliders,
  Sparkles
} from 'lucide-react';

interface WallpaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AcrylicSettings;
  onUpdateSettings: (newSettings: Partial<AcrylicSettings>) => void;
}

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}) => {
  const [customUrl, setCustomUrl] = useState('');
  const [activeTab, setActiveTab] = useState<'presets' | 'custom' | 'adjust'>('presets');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = !!settings.darkMode;

  if (!isOpen) return null;

  // Handle local image file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert('图片大小请小于 8MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const result = loadEvent.target?.result as string;
      if (result) {
        onUpdateSettings({ backgroundUrl: result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    onUpdateSettings({ backgroundUrl: customUrl.trim() });
    setCustomUrl('');
  };

  const handleRandomPreset = () => {
    const random = WALLPAPER_PRESETS[Math.floor(Math.random() * WALLPAPER_PRESETS.length)];
    onUpdateSettings({ backgroundUrl: random.url });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl rounded-3xl p-4 sm:p-6 relative shadow-2xl flex flex-col max-h-[90vh] transition-all"
        style={{
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(24px)',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: isDark ? '0 25px 50px -12px rgba(0, 0, 0, 0.6)' : '0 25px 50px -12px rgba(15, 23, 42, 0.15)',
        }}
      >
        {/* Modal Header */}
        <div className={`flex items-center justify-between pb-4 border-b shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500/10 text-emerald-600'
            }`}>
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                更换背景壁纸
              </h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                选择精选壁纸、自定义外链或上传本地美图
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

        {/* Tab Navigation */}
        <div className="flex items-center justify-between my-4 shrink-0">
          <div className={`flex items-center gap-1.5 p-1 rounded-xl border ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200/60'
          }`}>
            <button
              onClick={() => setActiveTab('presets')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'presets'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 shadow-xs'
                    : 'bg-white text-emerald-700 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              精选图库
            </button>
            <button
              onClick={() => setActiveTab('custom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'custom'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 shadow-xs'
                    : 'bg-white text-emerald-700 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              自定义 / 上传
            </button>
            <button
              onClick={() => setActiveTab('adjust')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'adjust'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 shadow-xs'
                    : 'bg-white text-emerald-700 shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              壁纸滤镜
            </button>
          </div>

          <button
            type="button"
            onClick={handleRandomPreset}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border shadow-xs transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-750'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5 text-emerald-500" />
            <span>随机切换</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1 scrollbar-thin scrollbar-thumb-slate-300/40">
          {activeTab === 'presets' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {WALLPAPER_PRESETS.map((wp) => {
                const isSelected = settings.backgroundUrl === wp.url;
                return (
                  <div
                    key={wp.id}
                    onClick={() => onUpdateSettings({ backgroundUrl: wp.url })}
                    className={`group relative rounded-2xl overflow-hidden aspect-video border-2 cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md ${
                      isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/30 scale-[1.02]' : isDark ? 'border-slate-800 hover:border-slate-600' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={wp.thumbnail}
                      alt={wp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 flex flex-col justify-end p-2">
                      <span className="text-[11px] font-bold text-white truncate drop-shadow-xs">
                        {wp.name}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="space-y-5 py-2">
              {/* Upload Local Image */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`p-6 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                  isDark
                    ? 'border-slate-700 hover:border-emerald-500/80 bg-slate-900/50'
                    : 'border-slate-300 hover:border-emerald-500/80 bg-slate-50/50'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 shadow-xs ${
                  isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'
                }`}>
                  <Upload className="w-6 h-6" />
                </div>
                <h4 className={`text-sm font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  点击上传本地壁纸图片
                </h4>
                <p className="text-xs text-slate-400 max-w-xs">
                  支持 JPG, PNG, WebP 高清大图 (推荐 1920x1080 及以上分辨率)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Online Image URL */}
              <form onSubmit={handleApplyCustomUrl} className="space-y-2">
                <label className={`block text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  或粘贴高清壁纸图片网络链接 (URL)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="url"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/photo-..."
                      className={`w-full pl-10 pr-3 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                        isDark
                          ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-500'
                          : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    应用链接
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'adjust' && (
            <div className="space-y-5 py-2">
              {/* Background Blur */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    背景虚化景深 (Blur)
                  </label>
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                    isDark ? 'text-emerald-400 bg-emerald-950/80 border border-emerald-800' : 'text-emerald-700 bg-emerald-50'
                  }`}>
                    {settings.backgroundBlur} px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="1"
                  value={settings.backgroundBlur}
                  onChange={(e) => onUpdateSettings({ backgroundBlur: parseInt(e.target.value) })}
                  className="w-full accent-emerald-500 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>原生高清清晰 (0px)</span>
                  <span>艺术景深微糊 (20px)</span>
                </div>
              </div>

              {/* Background Brightness */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    背景明暗度 (Brightness)
                  </label>
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                    isDark ? 'text-emerald-400 bg-emerald-950/80 border border-emerald-800' : 'text-emerald-700 bg-emerald-50'
                  }`}>
                    {settings.backgroundBrightness}%
                  </span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="120"
                  step="5"
                  value={settings.backgroundBrightness}
                  onChange={(e) => onUpdateSettings({ backgroundBrightness: parseInt(e.target.value) })}
                  className="w-full accent-emerald-500 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>柔和微暗 (70%)</span>
                  <span>鲜活阳光 (120%)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`mt-5 pt-3 border-t flex justify-end shrink-0 ${isDark ? 'border-slate-800' : 'border-slate-200/60'}`}>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-md shadow-slate-800/20 active:scale-95 transition-all cursor-pointer"
          >
            完成选择
          </button>
        </div>
      </div>
    </div>
  );
};
