import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  KeyRound,
  LogOut,
  MessageSquareHeart,
  Trash2,
  X,
} from 'lucide-react';
import type { MemoryItem, MessageItem, SiteSettings } from '../types';

interface AdminDrawerProps {
  open: boolean;
  envManaged: boolean;
  settings: SiteSettings;
  memories: MemoryItem[];
  messages: MessageItem[];
  token: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
}

type TabKey = 'messages' | 'photos' | 'letter' | 'security';

async function compressImageToDataUrl(file: File): Promise<string> {
  // Keep GIFs untouched so animations stay intact if under 6MB
  if (file.type === 'image/gif' && file.size <= 6 * 1024 * 1024) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
      reader.readAsDataURL(file);
    });
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.onload = () => {
      const src = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة'));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDrawer({
  open,
  envManaged,
  settings,
  memories,
  messages,
  token,
  onClose,
  onRefresh,
  onLogout,
}: AdminDrawerProps) {
  const [tab, setTab] = useState<TabKey>('messages');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Letter form state
  const [recipientName, setRecipientName] = useState(settings.recipientName);
  const [yearLabel, setYearLabel] = useState(settings.yearLabel);
  const [countdownTarget, setCountdownTarget] = useState(settings.countdownTarget.slice(0, 16));
  const [countdownNote, setCountdownNote] = useState(settings.countdownNote);
  const [letterSalutation, setLetterSalutation] = useState(settings.letterSalutation);
  const [letterBody, setLetterBody] = useState(settings.letterBody);
  const [letterClosing, setLetterClosing] = useState(settings.letterClosing);
  const [questionTitle, setQuestionTitle] = useState(settings.questionTitle);
  const [audioUrl, setAudioUrl] = useState(settings.audioUrl);

  // Add photo state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoDate, setPhotoDate] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Sync form fields when drawer opens or settings update, without losing active tab or notice
  useEffect(() => {
    setRecipientName(settings.recipientName);
    setYearLabel(settings.yearLabel);
    setCountdownTarget(settings.countdownTarget.slice(0, 16));
    setCountdownNote(settings.countdownNote);
    setLetterSalutation(settings.letterSalutation);
    setLetterBody(settings.letterBody);
    setLetterClosing(settings.letterClosing);
    setQuestionTitle(settings.questionTitle);
    setAudioUrl(settings.audioUrl);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const showOk = (text: string) => setNotice({ type: 'ok', text });
  const showErr = (text: string) => setNotice({ type: 'err', text });

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const normalizedTarget =
        countdownTarget.length === 16 ? `${countdownTarget}:00` : countdownTarget;
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          recipientName,
          yearLabel,
          countdownTarget: normalizedTarget,
          countdownNote,
          letterSalutation,
          letterBody,
          letterClosing,
          questionTitle,
          audioUrl,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showErr(data.error || 'تعذر حفظ التعديلات');
        return;
      }
      await onRefresh();
      showOk('تم حفظ تعديلات الجواب والإعدادات في الداتابيز');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const handleResetAnswer = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/answer', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ answer: 'reset' }),
      });
      if (!res.ok) {
        showErr('تعذر إعادة تعيين الإجابة');
        return;
      }
      await onRefresh();
      showOk('تم إعادة تعيين إجابة السؤال');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMessage = async (id: number) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/messages/${id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (!res.ok) {
        showErr('تعذر حذف الرسالة');
        return;
      }
      await onRefresh();
      showOk('تم حذف الرسالة');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setBusy(true);
    setNotice(null);
    let uploaded = 0;
    let lastError = '';
    try {
      for (const file of files) {
        try {
          const dataUrl = await compressImageToDataUrl(file);
          const res = await fetch('/api/memories/upload', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              dataUrl,
              caption: files.length === 1 ? photoCaption : '',
              memoryDate: files.length === 1 ? photoDate : '',
            }),
          });
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (!res.ok) {
            lastError = data.error || 'تعذر رفع الصورة';
          } else {
            uploaded += 1;
          }
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'تعذر قراءة أو رفع الصورة';
        }
      }
      if (uploaded > 0) {
        setPhotoCaption('');
        setPhotoDate('');
        await onRefresh();
      }
      if (fileInputRef.current) fileInputRef.current.value = '';

      if (uploaded > 0 && !lastError) {
        showOk(
          uploaded === 1
            ? 'تم رفع الصورة وحفظها في الداتابيز'
            : `تم رفع ${uploaded} صور وحفظها في الداتابيز`
        );
      } else if (uploaded > 0 && lastError) {
        showErr(`تم رفع ${uploaded} صور، وفشل بعضها: ${lastError}`);
      } else {
        showErr(lastError || 'تعذر رفع الصورة');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddPhotoUrl = async (e: FormEvent) => {
    e.preventDefault();
    if (!photoUrlInput.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/memories', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          imageUrl: photoUrlInput.trim(),
          caption: photoCaption,
          memoryDate: photoDate,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showErr(data.error || 'رابط الصورة غير صالح');
        return;
      }
      setPhotoUrlInput('');
      setPhotoCaption('');
      setPhotoDate('');
      await onRefresh();
      showOk('تم إضافة الصورة إلى ذكرياتنا');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMemory = async (id: number) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (!res.ok) {
        showErr('تعذر حذف الصورة');
        return;
      }
      await onRefresh();
      showOk('تم حذف الصورة');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showErr(data.error || 'تعذر تغيير كلمة المرور');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      showOk('تم تغيير كلمة المرور بنجاح');
    } catch {
      showErr('تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'messages', label: `الرسائل (${messages.length})` },
    { id: 'photos', label: `الصور (${memories.length})` },
    { id: 'letter', label: 'الجواب والموعد' },
    { id: 'security', label: 'كلمة المرور' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/12 bg-[#16060e] text-right shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-arabic-display text-2xl font-bold text-[#fff8f5]">
            لوحة التحكم
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-[#d8c1c8] transition hover:border-rose-400/40 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>قفل اللوحة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#cbb2ba] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-white/10 px-4 py-2.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setNotice(null);
              }}
              className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition ${
                tab === item.id
                  ? 'bg-[#f0c969]/18 text-[#f5d581]'
                  : 'text-[#cbb2ba] hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {notice && (
            <div
              role="status"
              className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs ${
                notice.type === 'ok'
                  ? 'border-[#f0c969]/35 bg-[#f0c969]/12 text-[#f6d98a]'
                  : 'border-rose-400/30 bg-rose-950/55 text-rose-200'
              }`}
            >
              {notice.text}
            </div>
          )}

          {tab === 'messages' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-[#e8d5dc]">
                  <MessageSquareHeart className="h-4 w-4 text-[#f0c969]" />
                  <span>
                    إجابة «{settings.questionTitle}»:{' '}
                    <strong className="text-[#f0c969]">
                      {settings.questionAnswer === 'yes' ? 'أكيد ✓' : 'لسه مجاوبتش'}
                    </strong>
                  </span>
                </div>
                {settings.questionAnswer === 'yes' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleResetAnswer()}
                    className="cursor-pointer text-[11px] text-[#cbb2ba] underline hover:text-[#f0c969]"
                  >
                    إعادة تعيين
                  </button>
                )}
              </div>

              {messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#b89ca4]">
                  لسه مفيش رسائل محفوظة في قاعدة البيانات.
                </p>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-2xl border border-white/10 bg-[#0c0307]/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#cbb2ba]">
                          {msg.mood && <span className="font-semibold text-[#f0c969]">{msg.mood}</span>}
                          {msg.mood && <span aria-hidden="true">·</span>}
                          <span dir="ltr" className="tabular-nums">
                            {new Date(msg.createdAt).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteMessage(msg.id)}
                          aria-label="حذف الرسالة"
                          className="cursor-pointer text-[#a88a94] transition hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#f8f1ee]">
                        {msg.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-6">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-[#f0c969]">إضافة صورة جديدة للذكريات</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="وصف قصير للصورة..."
                    className="rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-xs text-white placeholder-[#8f717b] outline-none focus:border-[#f0c969]/55"
                  />
                  <input
                    type="text"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    placeholder="التاريخ أو المناسبة (اختياري)"
                    className="rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-xs text-white placeholder-[#8f717b] outline-none focus:border-[#f0c969]/55"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => void handleUploadFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="gold-button inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-60"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{busy ? 'جاري رفع الصور...' : 'اختيار صور من الجهاز'}</span>
                  </button>
                </div>

                <form onSubmit={handleAddPhotoUrl} className="flex gap-2 pt-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="https://... رابط صورة مباشر"
                    className="flex-1 rounded-xl border border-white/10 bg-[#0c0307]/85 px-3 py-2 text-xs text-white placeholder-[#8f717b] outline-none focus:border-[#f0c969]/55"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#f0c969]/50 hover:text-[#f0c969] disabled:opacity-60"
                  >
                    إضافة
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#0c0307]"
                  >
                    <img
                      src={m.imageUrl}
                      alt={m.caption || 'ذكرى'}
                      referrerPolicy="no-referrer"
                      className="aspect-square w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteMemory(m.id)}
                      aria-label="حذف الصورة"
                      className="absolute top-2 left-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    {m.memoryDate && (
                      <p className="truncate px-2 py-1.5 text-center text-[10px] text-[#e0c8d0]">
                        {m.memoryDate}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'letter' && (
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">الاسم</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">السنة</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={yearLabel}
                    onChange={(e) => setYearLabel(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">موعد العد التنازلي</label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={countdownTarget}
                    onChange={(e) => setCountdownTarget(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3 py-2.5 text-xs text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">وصف الموعد</label>
                  <input
                    type="text"
                    value={countdownNote}
                    onChange={(e) => setCountdownNote(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">بداية الجواب</label>
                  <input
                    type="text"
                    value={letterSalutation}
                    onChange={(e) => setLetterSalutation(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#cbb2ba]">التوقيع</label>
                  <input
                    type="text"
                    value={letterClosing}
                    onChange={(e) => setLetterClosing(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#cbb2ba]">نص الجواب</label>
                <textarea
                  rows={5}
                  value={letterBody}
                  onChange={(e) => setLetterBody(e.target.value)}
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#0c0307]/85 p-3.5 text-sm leading-relaxed text-white outline-none focus:border-[#f0c969]/55"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#cbb2ba]">السؤال الأخير</label>
                <input
                  type="text"
                  value={questionTitle}
                  onChange={(e) => setQuestionTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#cbb2ba]">
                  رابط أغنية MP3 اختياري (اتركيه فاضي للموسيقى الهادئة المدمجة)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="https://example.com/song.mp3"
                  className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-xs text-white placeholder-[#8f717b] outline-none focus:border-[#f0c969]/55"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="gold-button inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>{busy ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
              </button>
            </form>
          )}

          {tab === 'security' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-[#f0c969]">
                <KeyRound className="h-4 w-4" />
                <span>الدخول محمي بكلمة مرور فقط بدون أي بريد إلكتروني</span>
              </div>

              {envManaged ? (
                <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-[#cbb2ba]">
                  كلمة المرور مضبوطة حالياً عبر متغير البيئة APP_PASSWORD على السيرفر. لتغييرها، عدلي القيمة من إعدادات الأسرار (Secrets).
                </p>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs text-[#cbb2ba]">كلمة المرور الحالية</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#cbb2ba]">كلمة المرور الجديدة</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0c0307]/85 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#f0c969]/55"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="gold-button min-h-[44px] w-full cursor-pointer rounded-full px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                  >
                    {busy ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
