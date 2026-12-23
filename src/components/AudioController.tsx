import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface AudioControllerProps {
  audioUrl?: string;
  autoPlayRequested: boolean;
}

const CHORD_SEQUENCE = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0],  // G
];

export function AudioController({ audioUrl, autoPlayRequested }: AudioControllerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const cleanUrl = (audioUrl || '').trim();

  const stopSynth = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const playGentleChord = useCallback((ctx: AudioContext) => {
    const chord = CHORD_SEQUENCE[stepRef.current % CHORD_SEQUENCE.length];
    stepRef.current += 1;
    const now = ctx.currentTime;

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.22);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.032 : 0.018, now + idx * 0.22 + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 3.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 3.4);
    });
  }, []);

  const startSynth = useCallback(async () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      if (ctxRef.current.state === 'suspended') {
        await ctxRef.current.resume();
      }
      stopSynth();
      playGentleChord(ctxRef.current);
      timerRef.current = window.setInterval(() => {
        if (ctxRef.current && ctxRef.current.state === 'running') {
          playGentleChord(ctxRef.current);
        }
      }, 3600);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [playGentleChord, stopSynth]);

  const startAudio = useCallback(async () => {
    if (cleanUrl && audioElRef.current) {
      stopSynth();
      try {
        await audioElRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        // Gracefully fall back to gentle ambient chords if custom URL fails to play
        await startSynth();
        return;
      }
    }
    await startSynth();
  }, [cleanUrl, startSynth, stopSynth]);

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    stopSynth();
    setIsPlaying(false);
  }, [stopSynth]);

  const toggle = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      void startAudio();
    }
  };

  useEffect(() => {
    if (autoPlayRequested && !isPlaying) {
      void startAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayRequested]);

  // Switch cleanly when owner changes the custom audio URL while playing
  useEffect(() => {
    if (!isPlaying) return;
    if (cleanUrl) {
      stopSynth();
      void audioElRef.current?.play().catch(() => {
        void startSynth();
      });
    } else {
      void startSynth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanUrl]);

  useEffect(() => {
    return () => {
      stopSynth();
      if (ctxRef.current) {
        void ctxRef.current.close();
      }
    };
  }, [stopSynth]);

  return (
    <>
      {cleanUrl && (
        <audio ref={audioElRef} src={cleanUrl} loop preload="none" />
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? 'إيقاف الأغنية' : 'تشغيل الأغنية'}
        className="fixed bottom-4 left-4 z-40 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-[#1a0811]/80 px-3.5 py-2 text-xs font-medium text-[#f8f1ee]/90 backdrop-blur-md transition hover:border-[#f0c969]/45 hover:text-[#f0c969] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c969]"
      >
        {isPlaying ? (
          <Volume2 className="h-3.5 w-3.5 text-[#f0c969]" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-[#c7aeb5]" />
        )}
        <span className="whitespace-nowrap">
          {isPlaying ? 'الأغنية شغالة' : 'شغلي الأغنية'}
        </span>
      </button>
    </>
  );
}
