import { useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { Lock, X } from 'lucide-react';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';

interface PasswordGateProps {
  open: boolean;
  currentUser: User | null;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

export function PasswordGate({
  open,
  currentUser,
  onClose,
  onAuthenticated,
}: PasswordGateProps) {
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

  const isUnauthorizedUser =
    currentUser !== null &&
    (currentUser.email !== ADMIN_EMAIL || !currentUser.emailVerified);

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.email !== ADMIN_EMAIL || !result.user.emailVerified) {
        await signOut(auth);
        setError('هذا الحساب غير مصرح له بفتح لوحة التحكم.');
        return;
      }
      onAuthenticated(result.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('popup-closed-by-user')) {
        setError('تم إغلاق نافذة تسجيل الدخول.');
      } else {
        setError('تعذر تسجيل الدخول حالياً، جرب تاني.');
      }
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
        className="animate-soft-reveal relative w-full max-w-sm rounded-3xl border border-white/12 bg-[#16060e]/95 p-7 text-center shadow-[0_24px_65px_rgba(0,0,0,0.65)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#cbb2ba] transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#f0c969]/30 bg-[#f0c969]/12 text-[#f0c969]">
          <Lock className="h-5 w-5" />
        </div>

        <h2 className="font-arabic-display mt-3 text-3xl font-bold text-[#fff8f5]">
          لوحة التحكم
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#cbb2ba]">
          مفاجأة ملك تفتح مباشرة للجميع، ولوحة التحكم محمية بقاعدة بيانات Firebase لقراءة الرسائل وتعديل الصور والجواب بأمان.
        </p>

        {isUnauthorizedUser && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/25 bg-rose-950/50 px-3 py-2 text-xs text-rose-200"
          >
            الحساب الحالي غير مصرح له بالدخول. سجل دخول بحساب المالك.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/25 bg-rose-950/50 px-3 py-2 text-xs text-rose-200"
          >
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleGoogleSignIn()}
          className="gold-button mt-6 min-h-[46px] w-full cursor-pointer rounded-full px-6 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'جاري تسجيل الدخول...' : 'الدخول بحساب Google للمالك'}
        </button>
      </div>
    </div>
  );
}
