import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import type { AuthStatus } from '../types';

interface PasswordGateProps {
  open: boolean;
  authStatus: AuthStatus;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

export function PasswordGate({
  open,
  authStatus,
  onClose,
  onAuthenticated,
}: PasswordGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isSetup = !authStatus.configured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.trim().length < (isSetup ? 4 : 1)) {
      setError(
        isSetup
          ? 'اختر كلمة مرور من 4 حروف أو أرقام على الأقل'
          : 'اكتب كلمة المرور الأول'
      );
      return;
    }

    if (isSetup && password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/login';
      const payload = isSetup ? { password, confirmPassword } : { password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };

      if (!res.ok || !data.token) {
        setError(data.error || 'حصلت مشكلة، جرب تاني');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token);
    } catch {
      setError('تعذر الاتصال بالسيرفر، جرب تاني');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 px-5 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-soft-reveal relative w-full max-w-sm rounded-3xl border border-white/12 bg-[#16060e]/95 p-7 text-right shadow-[0_24px_65px_rgba(0,0,0,0.65)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#cbb2ba] transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#f0c969]/30 bg-[#f0c969]/12 text-[#f0c969]">
            <Lock className="h-5 w-5" />
          </div>

          <h2 className="font-arabic-display mt-3 text-3xl font-bold text-[#fff8f5]">
            لوحة التحكم
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#cbb2ba]">
            {isSetup
              ? 'أول مرة تفتح لوحة التحكم — اختر كلمة مرور فقط بدون إيميل لقراءة الرسائل وتعديل الصور والجواب.'
              : 'دخول بكلمة مرور فقط بدون بريد إلكتروني.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6">
          <label
            htmlFor="admin-gate-password"
            className="mb-1.5 block text-xs font-medium text-[#d8c1c8]"
          >
            {isSetup ? 'كلمة المرور الجديدة' : 'كلمة المرور'}
          </label>
          <div className="relative">
            <input
              id="admin-gate-password"
              type={showPassword ? 'text' : 'password'}
              autoFocus
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? 'اكتب كلمة سر للوحة التحكم...' : 'اكتب كلمة السر...'}
              className="w-full rounded-xl border border-white/12 bg-[#0b0307]/90 py-3 pr-4 pl-11 text-sm text-[#fff8f5] placeholder-[#8f717b] transition outline-none focus:border-[#f0c969]/65 focus:ring-2 focus:ring-[#f0c969]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              className="absolute inset-y-0 left-0 flex w-11 items-center justify-center text-[#b89ca4] transition hover:text-[#f0c969]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {isSetup && (
            <div className="mt-4">
              <label
                htmlFor="admin-gate-confirm-password"
                className="mb-1.5 block text-xs font-medium text-[#d8c1c8]"
              >
                تأكيد كلمة المرور
              </label>
              <input
                id="admin-gate-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="اكتبها تاني للتأكيد..."
                className="w-full rounded-xl border border-white/12 bg-[#0b0307]/90 px-4 py-3 text-sm text-[#fff8f5] placeholder-[#8f717b] transition outline-none focus:border-[#f0c969]/65 focus:ring-2 focus:ring-[#f0c969]/20"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-rose-400/25 bg-rose-950/50 px-3 py-2 text-xs text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="gold-button mt-5 min-h-[44px] w-full cursor-pointer rounded-full px-6 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? 'جاري التحقق...'
              : isSetup
              ? 'حفظ كلمة المرور وفتح اللوحة'
              : 'دخول لوحة التحكم'}
          </button>
        </form>
      </div>
    </div>
  );
}
