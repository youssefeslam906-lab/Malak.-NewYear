import { useEffect } from 'react';

interface CelebrationSceneProps {
  recipientName: string;
  onContinue: () => void;
}

export function CelebrationScene({ recipientName, onContinue }: CelebrationSceneProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <section
      onClick={onContinue}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onContinue();
      }}
      className="relative z-20 flex min-h-dvh w-full cursor-pointer flex-col items-center justify-center px-6 text-center outline-none"
    >
      <div className="animate-soft-reveal flex flex-col items-center">
        <h1
          dir="ltr"
          className="font-serif-display text-4xl font-normal tracking-wide text-[#fff8f5] sm:text-6xl"
        >
          Happy New Year
        </h1>

        <p className="font-arabic-display mt-3 text-5xl font-bold text-[#fff8f5] sm:text-6xl">
          {recipientName}
        </p>

        <div className="mt-6 flex items-center gap-2 opacity-65">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#f0c969]" />
          <span className="h-1 w-1 rounded-full bg-[#f0c969]" />
          <span className="h-px w-10 bg-[#f0c969]/75" />
          <span className="h-1 w-1 rounded-full bg-[#f0c969]" />
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#f0c969]" />
        </div>
      </div>

      <span className="sr-only">اضغطي للمتابعة إلى الظرف</span>
    </section>
  );
}
