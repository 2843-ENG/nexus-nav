import React, { useState, useEffect } from 'react';
import { Lock, Unlock, KeyRound, ShieldAlert, Check, X, Eye, EyeOff, ShieldCheck, LogOut } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isUnlocked: boolean;
  adminPassword?: string;
  onUnlock: (password: string) => boolean;
  onSetPassword: (newPassword: string) => Promise<void>;
  onLock: () => void;
  darkMode?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  isUnlocked,
  adminPassword,
  onUnlock,
  onSetPassword,
  onLock,
  darkMode = false,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const hasExistingPassword = Boolean(adminPassword && adminPassword.trim().length > 0);

  useEffect(() => {
    setPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setErrorMsg('');
    setSuccessMsg('');
    setIsChangingPassword(false);
  }, [isOpen, isUnlocked]);

  if (!isOpen) return null;

  // Handle Unlock / Login
  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password) {
      setErrorMsg('请输入密码');
      return;
    }

    const success = onUnlock(password);
    if (success) {
      onClose();
    } else {
      setErrorMsg('密码错误，请重新输入');
    }
  };

  // Handle Initial Password Setup
  const handleSetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password || password.length < 3) {
      setErrorMsg('密码长度不能少于 3 个字符');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('两次输入的密码不一致');
      return;
    }

    try {
      await onSetPassword(password);
      onUnlock(password);
      setSuccessMsg('管理密码设置成功并自动解锁！');
      setTimeout(() => {
        onClose();
      }, 800);
    } catch {
      setErrorMsg('保存密码失败，请重试');
    }
  };

  // Handle Change Password
  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (hasExistingPassword && currentPassword !== adminPassword) {
      setErrorMsg('当前原密码错误');
      return;
    }
    if (!password || password.length < 3) {
      setErrorMsg('新密码长度不能少于 3 个字符');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('两次输入的新密码不一致');
      return;
    }

    try {
      await onSetPassword(password);
      setSuccessMsg('管理密码修改成功！');
      setIsChangingPassword(false);
      setPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
    } catch {
      setErrorMsg('保存新密码失败');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-3xl p-4 sm:p-6 relative shadow-2xl transition-all max-h-[90vh] overflow-y-auto"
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
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {isUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                {isUnlocked
                  ? '管理员鉴权与安全设置'
                  : hasExistingPassword
                  ? '密码解锁验证'
                  : '初始化管理密码'}
              </h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {isUnlocked
                  ? '当前已开启完整编辑管理权限'
                  : hasExistingPassword
                  ? '验证密码后即可访问隐藏分类及修改数据'
                  : '设置后未登录用户只能浏览公开分类'}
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

        {/* Content Body */}
        <div className="py-4">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2 font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Scenario A: User is currently UNLOCKED */}
          {isUnlocked ? (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-500 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>已登录 (编辑权限开启)</span>
                </div>
                <p className={`text-xs leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  您现在可以自由管理网址、分类（包含登录可见分类）、修改背景与透明度。
                </p>
              </div>

              {!isChangingPassword ? (
                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsChangingPassword(true)}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      darkMode
                        ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-xs'
                    }`}
                  >
                    <KeyRound className="w-4 h-4 text-sky-500" />
                    <span>修改管理员密码</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLock();
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>锁定并退出编辑 (只读模式)</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleChangePasswordSubmit} className="space-y-3 pt-1">
                  {hasExistingPassword && (
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        原密码
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="请输入当前的原密码"
                        className={`w-full px-3 py-2 text-xs rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                          darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      />
                    </div>
                  )}

                  <div>
                    <label className={`block text-xs font-bold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      新密码
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="设置新密码 (至少 3 位)"
                      className={`w-full px-3 py-2 text-xs rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                        darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-800'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      确认新密码
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="请再次输入新密码"
                      className={`w-full px-3 py-2 text-xs rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                        darkMode ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-800'
                      }`}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={`text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPassword ? '隐藏密码' : '显示明文'}</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsChangingPassword(false)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                          darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-md cursor-pointer"
                      >
                        确认保存
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          ) : hasExistingPassword ? (
            /* Scenario B: Password IS set and user is LOCKED -> Login / Unlock Form */
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  请输入访问/解锁密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入管理员密码..."
                    className={`w-full px-3 py-2.5 pr-10 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                      darkMode
                        ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                        : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-bold shadow-md shadow-sky-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>验证密码并解锁</span>
                </button>
              </div>
            </form>
          ) : (
            /* Scenario C: NO password set yet -> Initial Setup Form */
            <form onSubmit={handleSetPasswordSubmit} className="space-y-4">
              <div className={`p-3 rounded-2xl border text-xs ${darkMode ? 'bg-sky-950/40 border-sky-800/50 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'}`}>
                系统检测到尚未设置密码。请为数据库与本端设定主密码，设定后即可控制分类的「登录可见」权限。
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  设置管理员密码 <span className="text-rose-500">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="例如：admin123"
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                      : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  确认密码 <span className="text-rose-500">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="再次输入相同密码"
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800/80 text-slate-100 placeholder-slate-500'
                      : 'border-slate-200 bg-white text-slate-800 placeholder-slate-400'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                    darkMode ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPassword ? '隐藏密码' : '显示明文'}</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>保存密码并解锁</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
