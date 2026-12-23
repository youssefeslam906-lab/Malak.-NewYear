import { useState } from 'react';

interface EnvelopeSceneProps {
  recipientName: string;
  letterSalutation: string;
  onOpened: () => void;
}

export function EnvelopeScene({
  recipientName,
  letterSalutation,
  onOpened,
}: EnvelopeSceneProps) {
  const [opening, setOpening] = useState(false);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onOpened();
    }, 1050);
  };

  return (
    <section className="relative z-20 flex min-h-dvh w-full flex-col items-center justify-center px-6 py-12 text-center">
      <div className="animate-soft-reveal flex flex-col items-center">
        <h1 className="font-arabic-display mb-10 text-4xl font-bold text-[#fff8f5] sm:text-5xl">
          إلى {recipientName}
        </h1>

        <button
          type="button"
          onClick={handleOpen}
          aria-label="افتحي الظرف"
          className="group relative cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#f0c969]"
        >
          {/* Ambient glow behind envelope */}
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full bg-[#9b1b42]/25 blur-3xl transition duration-500 group-hover:bg-[#b5224e]/35"
          />

          <div
            className={`relative h-[168px] w-[264px] sm:h-[196px] sm:w-[308px] ${
              opening ? '' : 'animate-float-gentle'
            }`}
            style={{ perspective: '900px' }}
          >
            {/* Envelope back */}
            <div className="absolute inset-0 overflow-hidden rounded-lg bg-[#4e0c21] shadow-[0_24px_55px_rgba(0,0,0,0.62)]" />

            {/* Sliding parchment letter card inside */}
            <div
              className={`absolute inset-x-4 bottom-2 z-10 flex h-[86%] flex-col items-center justify-start rounded-t-md border border-[#e7d8cb] bg-[#fbf5ef] pt-5 shadow-md transition-transform duration-700 ease-out ${
                opening ? '-translate-y-24 opacity-100' : 'translate-y-0 opacity-95'
              }`}
            >
              <span className="font-arabic-display text-lg font-bold text-[#7d1834]">
                {letterSalutation}
              </span>
              <div className="mt-3 h-px w-16 bg-[#d6c2b4]" />
              <div className="mt-2 h-px w-24 bg-[#e4d5c9]" />
            </div>

            {/* Bottom & side envelope flaps */}
            <svg
              viewBox="0 0 300 190"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-lg"
              preserveAspectRatio="none"
            >
              {/* Left flap */}
              <polygon points="0,0 150,104 0,190" fill="#6b122c" />
              {/* Right flap */}
              <polygon points="300,0 150,104 300,190" fill="#651029" />
              {/* Bottom flap */}
              <polygon points="0,190 150,94 300,190" fill="#590e24" />
              {/* Subtle crease lines */}
              <line x1="0" y1="190" x2="150" y2="94" stroke="rgba(255,215,220,0.08)" strokeWidth="1" />
              <line x1="300" y1="190" x2="150" y2="94" stroke="rgba(255,215,220,0.08)" strokeWidth="1" />
            </svg>

            {/* Top triangular flap that hinges open */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[58%] origin-top transition-transform duration-500 ease-in-out"
              style={{
                transform: opening ? 'rotateX(175deg)' : 'rotateX(0deg)',
                transformStyle: 'preserve-3d',
              }}
            >
              <svg
                viewBox="0 0 300 110"
                className="h-full w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)]"
                preserveAspectRatio="none"
              >
                <polygon points="0,0 300,0 150,108" fill="#811736" />
                <polygon
                  points="0,0 300,0 150,108"
                  fill="none"
                  stroke="rgba(240,201,105,0.16)"
                  strokeWidth="1"
                />
              </svg>
            </div>

            {/* Golden wax seal button */}
            <div
              className={`absolute top-[48%] left-1/2 z-40 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-all duration-300 sm:h-12 sm:w-12 ${
                opening ? 'scale-75 opacity-0' : 'scale-100 opacity-100 group-hover:scale-105'
              }`}
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #f9e19b 0%, #e1b44f 52%, #a87b22 100%)',
                border: '2px solid rgba(255, 240, 194, 0.55)',
              }}
            >
              <div className="h-4 w-4 rounded-full border border-[#8c6318]/45 bg-[#d5a33b]/30" />
            </div>
          </div>
        </button>

        <p className="mt-7 text-xs font-medium text-[#cbb2ba]">
          {opening ? 'جاري فتح الجواب...' : 'دوسي على الظرف'}
        </p>
      </div>
    </section>
  );
}
