import { AlertCircle, CheckCircle2, LogOut, Save, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const {
    user,
    displayName,
    busy,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithFacebook,
    updateDisplayName,
    signOutUser,
  } = useAuth();

  const [nameInput, setNameInput] = useState(displayName);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName, open]);

  useEffect(() => {
    if (!open) {
      clearAuthError();
      setSavedToast(false);
    }
  }, [open, clearAuthError]);

  if (!open) return null;

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setSavedToast(false);
    const ok = await updateDisplayName(nameInput);
    if (ok) {
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2500);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="هەژماری بەکارهێنەر"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#1f2d25] shadow-2xl overflow-hidden ks-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1c2821]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {user ? 'هەژمارەکەت' : 'چوونەژوورەوە'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {user ? 'ناوی خۆت بۆ کۆمێنتەکان ڕێکبخە' : 'بۆ لایک و کۆمێنت لە هەواڵەکان بچۆ ژوورەوە'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="داخستن"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1a261f] flex items-center justify-center text-slate-500 dark:text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {savedToast && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>ناوەکەت بە سەرکەوتوویی پاشەکەوت کرا.</span>
            </div>
          )}

          {!user ? (
            <div className="space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await signInWithGoogle();
                  if (ok) {
                    // keep modal open briefly? or close smoothly — keep open so they can customize their display name!
                  }
                }}
                className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#152019] border border-slate-300 dark:border-[#2a3b31] hover:bg-slate-50 dark:hover:bg-[#1b2920] text-slate-900 dark:text-white text-sm font-bold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 shrink-0" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                  />
                </svg>
                <span>چوونەژوورەوە بە گووگڵ (جیمەیڵ)</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await signInWithFacebook();
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 fill-current shrink-0" aria-hidden="true">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
                </svg>
                <span>چوونەژوورەوە بە فەیسبووک</span>
              </button>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                پاش چوونەژوورەوە، دەتوانیت ناوی پیشاندانی خۆت بنووسیت تا لەسەر هەموو کۆمێنتەکانت دەربکەوێت.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#121c16] border border-slate-200/80 dark:border-[#1f2d25]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-emerald-500/40 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-extrabold text-base flex items-center justify-center shrink-0">
                    {(displayName || 'ک').slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {displayName}
                  </div>
                  {user.email && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                      {user.email}
                    </div>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveName} className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  ناوی پیشاندان (لە کۆمێنتەکاندا دەردەکەوێت)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={60}
                    placeholder="بۆ نموونە: ئارام هەولێری"
                    className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#121c16] border border-slate-200 dark:border-[#1f2d25] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={busy || nameInput.trim().length < 2}
                    className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>پاشەکەوت</span>
                  </button>
                </div>
              </form>

              <div className="pt-3 border-t border-slate-100 dark:border-[#1a261f] flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await signOutUser();
                    onClose();
                  }}
                  className="h-9 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>چوونەدەرەوە</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-xl bg-slate-100 dark:bg-[#141f19] hover:bg-slate-200 dark:hover:bg-[#1d2b24] text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                >
                  تەواو
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
