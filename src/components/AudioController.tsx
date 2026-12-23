import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface AudioControllerProps {
  audioUrl?: string;
  autoPlayRequested: boolean;
}

const DEFAULT_SONG_URL = '/audio/malak-song.mp3';

export function AudioController({ audioUrl, autoPlayRequested }: AudioControllerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const cleanUrl = (audioUrl || '').trim();
  const activeSrc = cleanUrl || DEFAULT_SONG_URL;

  const startAudio = useCallback(async () => {
    const el = audioElRef.current;
    if (!el) return;
    try {
      el.volume = 0.85;
      await el.play();
      setIsPlaying(true);
    } catch {
      // If a custom external URL fails to play, fall back to the bundled Malak song
      if (cleanUrl && el.src !== new URL(DEFAULT_SONG_URL, window.location.origin).href) {
        try {
          el.src = DEFAULT_SONG_URL;
          await el.play();
          setIsPlaying(true);
          return;
        } catch {
          // Autoplay blocked by browser until user taps the pill
        }
      }
      setIsPlaying(false);
    }
  }, [cleanUrl]);

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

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

  // Switch cleanly when owner changes the audio URL in the Admin Control Panel
  useEffect(() => {
    const el = audioElRef.current;
    if (!el) return;
    el.pause();
    el.load();
    if (isPlaying) {
      void startAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSrc]);

  useEffect(() => {
    return () => {
      audioElRef.current?.pause();
    };
  }, []);

  return (
    <>
      <audio
        ref={audioElRef}
        src={activeSrc}
        loop
        preload="auto"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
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
