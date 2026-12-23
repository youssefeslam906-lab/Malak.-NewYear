import { useEffect, useState } from 'react';

interface CountdownSceneProps {
  yearLabel: string;
  targetDate: string;
  note: string;
  onStartCelebration: () => void;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function calcTimeLeft(targetIso: string): TimeLeft {
  const target = Date.parse(targetIso);
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    reached: false,
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownScene({
  yearLabel,
  targetDate,
  note,
  onStartCelebration,
}: CountdownSceneProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calcTimeLeft(targetDate));

  useEffect(() => {
    setTimeLeft(calcTimeLeft(targetDate));
    const id = window.setInterval(() => {
      setTimeLeft(calcTimeLeft(targetDate));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetDate]);

  const boxes = [
    { label: 'ثانية', value: pad2(timeLeft.seconds) },
    { label: 'دقيقة', value: pad2(timeLeft.minutes) },
    { label: 'ساعة', value: pad2(timeLeft.hours) },
    { label: 'يوم', value: pad2(timeLeft.days) },
  ];

  return (
    <section className="relative z-20 flex min-h-dvh w-full flex-col items-center justify-center px-5 py-12 text-center">
      <div className="animate-soft-reveal flex w-full max-w-md flex-col items-center">
        <p
          dir="ltr"
          className="font-serif-display gold-text-shimmer text-[56px] leading-none tracking-[0.16em] sm:text-7xl"
        >
          {yearLabel}
        </p>
        <p
          dir="ltr"
          className="font-serif-display mt-2 text-[11px] tracking-[0.44em] text-[#f0c969]/80 uppercase"
        >
          New Year
        </p>

        <h1 className="font-arabic-display mt-5 text-[34px] font-bold tracking-wide text-[#fff8f5] sm:text-[42px]">
          العد التنازلي
        </h1>

        <div
          dir="ltr"
          className="mt-7 grid w-full max-w-[340px] grid-cols-4 gap-3 sm:max-w-[400px] sm:gap-4"
        >
          {boxes.slice().reverse().map((box) => (
            <div key={box.label} className="flex flex-col items-center gap-2">
              <div className="flex aspect-[0.95/1] w-full items-center justify-center rounded-2xl border border-white/10 bg-[#230a15]/78 shadow-[0_12px_28px_rgba(0,0,0,0.45)] backdrop-blur-md">
                <span className="font-serif-display text-2xl font-normal text-[#fff8f5] tabular-nums sm:text-3xl">
                  {box.value}
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#cbb2ba]">
                {box.label}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-7 text-xs text-[#cbb2ba]/90 sm:text-sm">
          {timeLeft.reached ? 'السنة الجديدة بدأت خلاص' : note}
        </p>

        <button
          type="button"
          onClick={onStartCelebration}
          className="gold-button mt-5 min-h-[46px] cursor-pointer rounded-full px-8 py-3 text-sm font-bold whitespace-nowrap"
        >
          تعالي نشوف المفاجأة دلوقتي
        </button>

        <button
          type="button"
          onClick={onStartCelebration}
          className="mt-4 cursor-pointer text-[11px] text-[#cbb2ba]/65 underline decoration-white/25 underline-offset-4 transition hover:text-[#f0c969] hover:decoration-[#f0c969]/60"
        >
          تخطي العد التنازلي
        </button>
      </div>
    </section>
  );
}
