import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Send,
  Settings,
  X,
} from 'lucide-react';
import type { MemoryItem, SiteSettings } from '../types';

interface StorySceneProps {
  settings: SiteSettings;
  memories: MemoryItem[];
  messagesCount: number;
  isAdminLoggedIn: boolean;
  onAnswerYes: () => Promise<void>;
  onSendMessage: (mood: string, body: string) => Promise<void>;
  onCelebrateBurst: () => void;
  onReplay: () => void;
  onOpenAdmin: () => void;
}

const MOOD_OPTIONS = [
  'فرحانة أوي',
  'مستنية 2027',
  'مكسوفة شوية',
  'بحبك أوي',
  'عايزة أشوفك',
];

const POLAROID_TILTS = ['-2.6deg', '2.1deg', '-1.4deg', '2.8deg', '-2.2deg', '1.6deg'];

export function StoryScene({
  settings,
  memories,
  messagesCount,
  isAdminLoggedIn,
  onAnswerYes,
  onSendMessage,
  onCelebrateBurst,
  onReplay,
  onOpenAdmin,
}: StorySceneProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [thinkCount, setThinkCount] = useState(0);
  const [answering, setAnswering] = useState(false);

  const [selectedMood, setSelectedMood] = useState<string>('فرحانة أوي');
  const [messageBody, setMessageBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgNotice, setMsgNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const answeredYes = settings.questionAnswer === 'yes';

  useEffect(() => {
    if (!selectedMemory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMemory(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMemory]);

  const scrollGallery = (direction: 'prev' | 'next') => {
    const el = scrollerRef.current;
    if (!el) return;
    // RTL scrollLeft is negative in modern Chromium/Firefox
    const step = Math.min(280, el.clientWidth * 0.72);
    el.scrollBy({ left: direction === 'next' ? -step : step, behavior: 'smooth' });
  };

  const handleYes = async () => {
    if (answering) return;
    setAnswering(true);
    try {
      await onAnswerYes();
      onCelebrateBurst();
    } finally {
      setAnswering(false);
    }
  };

  const handleThink = () => {
    setThinkCount((prev) => prev + 1);
  };

  const handleSubmitMessage = async (e: FormEvent) => {
    e.preventDefault();
    setMsgNotice(null);
    const trimmed = messageBody.trim();
    if (!trimmed) {
      setMsgNotice({ type: 'err', text: 'اكتبي رسالة الأول قبل ما تبعتي' });
      return;
    }
    setSendingMsg(true);
    try {
      await onSendMessage(selectedMood, trimmed);
      setMessageBody('');
      onCelebrateBurst();
      setMsgNotice({ type: 'ok', text: 'رسالتك اتحفظت في الداتابيز ووصلتلي يا ملك' });
    } catch (err) {
      setMsgNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'حصلت مشكلة في حفظ الرسالة',
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const letterParagraphs = settings.letterBody
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <main className="relative z-20 flex min-h-dvh w-full flex-col items-center pb-24">
      {/* 1. Opening Header */}
      <header className="animate-soft-reveal flex w-full max-w-3xl flex-col items-center px-6 pt-14 text-center sm:pt-16">
        <p
          dir="ltr"
          className="font-serif-display text-2xl tracking-wide text-[#f4e4dc] sm:text-3xl"
        >
          Happy New Year
        </p>
        <h1 className="font-arabic-display mt-1 text-4xl font-bold text-[#fff8f5] sm:text-5xl">
          {settings.recipientName}
        </h1>

        <div className="mt-7 flex w-full max-w-xs items-center gap-3 text-[#c9aeb7]/80">
          <span className="h-px flex-1 bg-white/15" />
          <span className="text-[11px] font-medium">جواب</span>
          <span className="h-px flex-1 bg-white/15" />
        </div>
      </header>

      {/* 2. Cream Parchment Letter Card with Crimson Ribbon Corner */}
      <section className="animate-soft-reveal mt-6 w-full max-w-[440px] px-5 sm:max-w-[520px]">
        <article className="relative overflow-hidden rounded-2xl bg-[#fbf5ef] px-7 py-9 text-center text-[#2e141c] shadow-[0_24px_65px_rgba(0,0,0,0.58)] sm:px-10 sm:py-11">
          {/* Signature diagonal burgundy ribbon & bow on top-right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 -right-2 h-24 w-24 overflow-hidden"
          >
            <svg viewBox="0 0 110 110" className="h-full w-full">
              <path
                d="M 18 0 L 110 92 L 110 74 L 36 0 Z"
                fill="#7d1834"
              />
              <path
                d="M 28 0 L 110 82 L 110 79 L 31 0 Z"
                fill="rgba(240,201,105,0.28)"
              />
              {/* Delicate ribbon knot / loops */}
              <ellipse
                cx="64"
                cy="34"
                rx="9"
                ry="5"
                transform="rotate(-40 64 34)"
                fill="#961d3e"
              />
              <ellipse
                cx="78"
                cy="48"
                rx="5"
                ry="9"
                transform="rotate(-45 78 48)"
                fill="#67122b"
              />
              <circle cx="71" cy="41" r="4" fill="#a82246" />
            </svg>
          </div>

          <h2 className="font-arabic-display text-3xl font-bold text-[#8c1d3c]">
            {settings.letterSalutation}
          </h2>

          <div className="mt-5 space-y-4 text-[15px] leading-[1.9] font-medium text-[#3b1c25] sm:text-base">
            {letterParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-7 pt-2">
            <span className="font-arabic-display text-2xl font-bold text-[#8c1d3c]">
              {settings.letterClosing}
            </span>
          </div>
        </article>
      </section>

      {/* 3. Polaroid Memories Fairy-Light Gallery */}
      <section className="mt-16 w-full max-w-5xl text-center sm:mt-20">
        <h2 className="font-arabic-display text-3xl font-bold text-[#fff8f5] sm:text-4xl">
          ذكرياتنا
        </h2>

        <div className="relative mt-6">
          {/* Hanging fairy light wire & glowing bulbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative mx-auto -mb-5 h-10 w-full max-w-5xl overflow-hidden"
          >
            <svg
              viewBox="0 0 1000 60"
              className="h-full w-full"
              preserveAspectRatio="none"
            >
              <path
                d="M 0 12 Q 250 48, 500 22 T 1000 18"
                fill="none"
                stroke="rgba(218, 190, 148, 0.38)"
                strokeWidth="1.6"
              />
            </svg>
            {[7, 19, 32, 46, 59, 73, 86, 94].map((pct, idx) => (
              <span
                key={pct}
                className="animate-bulb absolute h-2.5 w-2.5 rounded-full bg-[#ffe6a3] shadow-[0_0_12px_4px_rgba(240,201,105,0.55)]"
                style={{
                  left: `${pct}%`,
                  top: `${idx % 2 === 0 ? 38 : 54}%`,
                  animationDelay: `${idx * 0.45}s`,
                }}
              />
            ))}
          </div>

          {memories.length === 0 ? (
            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-white/10 bg-[#1a0811]/65 px-6 py-10 text-sm text-[#cbb2ba]">
              لسه مفيش صور مضافة. تقدري تضيفي ذكرياتكم من زر إدارة الداتابيز بالأسفل.
            </div>
          ) : (
            <div
              ref={scrollerRef}
              className="no-scrollbar overflow-x-auto scroll-smooth"
            >
              <div className="mx-auto flex w-max items-stretch gap-5 px-6 pt-7 pb-9 lg:gap-7">
              {memories.map((memory, idx) => {
                const tilt = POLAROID_TILTS[idx % POLAROID_TILTS.length];
                const isBroken = brokenImages[memory.id];
                const scale = memory.imageScale && memory.imageScale > 1 ? memory.imageScale : 1;

                return (
                  <button
                    key={memory.id}
                    type="button"
                    onClick={() => setSelectedMemory(memory)}
                    style={{ transform: `rotate(${tilt})` }}
                    className="group relative w-[210px] shrink-0 cursor-pointer snap-center rounded-[4px] bg-[#fdfaf7] p-2.5 pb-9 text-right shadow-[0_18px_40px_rgba(0,0,0,0.52)] transition duration-200 hover:z-20 hover:scale-[1.04] hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f0c969] sm:w-[228px]"
                  >
                    {/* Tiny golden pin/clip holding polaroid to string */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-3 left-1/2 h-5 w-2 -translate-x-1/2 rounded-sm bg-gradient-to-b from-[#e9c878] to-[#9b7427] shadow-sm"
                    />

                    <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-[#241017]">
                      {isBroken ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#3b0f22] to-[#14060d] p-4 text-center text-[#f0c969]/75">
                          <ImageIcon className="h-7 w-7" />
                          <span className="text-[11px] text-[#e7d4da]">
                            {memory.caption || 'ذكرى حلوة'}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={memory.imageUrl}
                          alt={memory.caption || 'ذكرى مع ملك'}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [memory.id]: true }))
                          }
                          style={{
                            transform: scale > 1 ? `scale(${scale})` : undefined,
                          }}
                          className="h-full w-full object-cover object-center transition duration-300 group-hover:brightness-105"
                        />
                      )}
                    </div>

                    {memory.memoryDate && (
                      <p className="mt-2 truncate text-center text-[11px] font-medium text-[#6e4652]">
                        {memory.memoryDate}
                      </p>
                    )}
                  </button>
                );
              })}
              </div>
            </div>
          )}

          {memories.length > 0 && (
            <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-[#cbb2ba]/75">
              <button
                type="button"
                onClick={() => scrollGallery('prev')}
                aria-label="الصورة السابقة"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#cbb2ba] transition hover:bg-white/10 hover:text-[#f0c969]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span>اسحبي واضغطي على الصور</span>
              <button
                type="button"
                onClick={() => scrollGallery('next')}
                aria-label="الصورة التالية"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#cbb2ba] transition hover:bg-white/10 hover:text-[#f0c969]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4. The Question ("نكمّل 2027 سوا؟") */}
      <section className="mt-20 flex w-full max-w-md flex-col items-center px-6 text-center sm:mt-24">
        <p
          dir="ltr"
          className="font-serif-display text-[11px] tracking-[0.28em] text-[#cbb2ba]/75 uppercase"
        >
          One Last Thing
        </p>

        <h2 className="font-arabic-display mt-3 text-4xl font-bold text-[#fff8f5] sm:text-5xl">
          {settings.questionTitle}
        </h2>

        {!answeredYes ? (
          <>
            <div className="mt-7 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleYes()}
                disabled={answering}
                className="gold-button min-h-[44px] min-w-[122px] cursor-pointer rounded-full px-7 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                {answering ? '...' : 'أكيد'}
              </button>

              <button
                type="button"
                onClick={handleThink}
                className="min-h-[44px] min-w-[104px] cursor-pointer rounded-full border border-white/18 bg-[#220a15]/70 px-6 py-2.5 text-sm font-medium text-[#e9d5db] transition hover:border-white/35 hover:text-white"
                style={{
                  transform:
                    thinkCount > 0
                      ? `translateX(${thinkCount % 2 === 0 ? 8 : -8}px) scale(${Math.max(0.86, 1 - thinkCount * 0.04)})`
                      : undefined,
                }}
              >
                هفكر
              </button>
            </div>

            <p className="mt-4 min-h-[20px] text-xs font-medium text-[#f0c969]">
              {thinkCount === 0
                ? ''
                : thinkCount === 1
                ? 'مفيش تفكير في الموضوع ده'
                : thinkCount === 2
                ? 'الاختيار واضح أهو يا ملك'
                : 'مضطرة تدوسي أكيد خلاص'}
            </p>
          </>
        ) : (
          <div className="animate-soft-reveal mt-6 flex flex-col items-center">
            <div className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#f0c969]/45 bg-[#f0c969]/18 px-7 py-2 text-sm font-bold text-[#f7da8c]">
              <Check className="h-4 w-4" />
              <span>أكيد</span>
            </div>

            <div className="mt-7 space-y-2 text-center">
              <p className="text-[11px] text-[#cbb2ba]/70">محفوظة جنب</p>
              <p
                dir="ltr"
                className="font-serif-display text-sm tracking-[0.22em] text-[#f0c969]"
              >
                | Welcome {settings.yearLabel} |
              </p>
              <p className="font-arabic-display text-xl font-bold text-[#fff8f5] sm:text-2xl">
                {settings.yearLabel} جاية، وسنتي أولتها معاكي.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 5. Message Box ("اكتبيلي اللي جواكي") */}
      <section className="mt-14 w-full max-w-[460px] px-5 sm:mt-16">
        <div className="rounded-3xl border border-white/10 bg-[#1a0710]/82 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.52)] backdrop-blur-md sm:p-8">
          <Heart className="mx-auto h-5 w-5 text-[#e68ca5]" strokeWidth={1.6} />

          <h2 className="font-arabic-display mt-3 text-3xl font-bold text-[#fff8f5]">
            اكتبيلي اللي جواكي
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-[#cbb2ba]">
            أي حاجة نفسك تقوليها قبل السنة الجديدة.. رسالتك هتتحفظ في الداتابيز وتوصلي على طول.
          </p>

          <form onSubmit={handleSubmitMessage} className="mt-6 text-right">
            <p className="mb-2.5 text-center text-[11px] font-medium text-[#d8c1c8]">
              إحساسك دلوقتي
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {MOOD_OPTIONS.map((mood) => {
                const active = selectedMood === mood;
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => setSelectedMood(mood)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition ${
                      active
                        ? 'border-[#f0c969]/70 bg-[#f0c969]/16 text-[#f5d581]'
                        : 'border-white/12 bg-white/[0.03] text-[#d0b6be] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={4}
              maxLength={2000}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder={`اكتبي كل اللي في قلبك هنا يا ${settings.recipientName}...`}
              className="mt-5 w-full resize-none rounded-2xl border border-white/10 bg-[#0d0308]/88 p-4 text-sm leading-relaxed text-[#fff8f5] placeholder-[#8f717b] transition outline-none focus:border-[#f0c969]/55 focus:ring-2 focus:ring-[#f0c969]/15"
            />

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#a98c96]">
              <span dir="ltr" className="tabular-nums">
                {todayFormatted}
              </span>
              <span>
                {messagesCount > 0
                  ? `عدد الرسائل المحفوظة: ${messagesCount}`
                  : 'رسالتك محفوظة في قاعدة البيانات'}
              </span>
            </div>

            {msgNotice && (
              <p
                role="status"
                className={`mt-3 rounded-xl border px-3 py-2 text-center text-xs ${
                  msgNotice.type === 'ok'
                    ? 'border-[#f0c969]/35 bg-[#f0c969]/12 text-[#f6d98a]'
                    : 'border-rose-400/30 bg-rose-950/55 text-rose-200'
                }`}
              >
                {msgNotice.text}
              </p>
            )}

            <button
              type="submit"
              disabled={sendingMsg}
              className="gold-button mt-4 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{sendingMsg ? 'جاري الحفظ...' : 'ابعتي الرسالة'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Quiet Footer Actions */}
      <footer className="mt-14 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-6 text-xs text-[#b89ca4]/80">
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#f0c969]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>إعادة العرض</span>
        </button>
        <span aria-hidden="true" className="text-white/20">·</span>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#f0c969]"
        >
          {isAdminLoggedIn ? <Settings className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          <span>لوحة التحكم</span>
        </button>
      </footer>

      {/* Polaroid Lightbox Modal */}
      {selectedMemory && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMemory(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-soft-reveal relative w-full max-w-sm rounded-md bg-[#fdfaf7] p-3.5 pb-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedMemory(null)}
              aria-label="إغلاق"
              className="absolute -top-3 -left-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#1c0812] text-white shadow-lg transition hover:text-[#f0c969]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-square w-full overflow-hidden rounded-[2px] bg-[#241017]">
              <img
                src={selectedMemory.imageUrl}
                alt={selectedMemory.caption || 'ذكرى مع ملك'}
                referrerPolicy="no-referrer"
                style={{
                  transform:
                    selectedMemory.imageScale > 1
                      ? `scale(${selectedMemory.imageScale})`
                      : undefined,
                }}
                className="h-full w-full object-cover"
              />
            </div>

            {selectedMemory.caption && (
              <p className="font-arabic-display mt-4 text-xl font-bold text-[#3b1c25]">
                {selectedMemory.caption}
              </p>
            )}
            {selectedMemory.memoryDate && (
              <p className="mt-1 text-xs text-[#7d5a64]">
                {selectedMemory.memoryDate}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
