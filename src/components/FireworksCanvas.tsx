import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

interface FireworksCanvasProps {
  active: boolean;
  intensity?: 'ambient' | 'celebration';
  burstTrigger?: number;
}

const COLORS = [
  '255, 244, 216',
  '240, 201, 105',
  '255, 255, 255',
  '238, 178, 192',
];

export function FireworksCanvas({
  active,
  intensity = 'celebration',
  burstTrigger = 0,
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const spawnBurstRef = useRef<(cx?: number, cy?: number) => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let timer = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnRingBurst = (customX?: number, customY?: number) => {
      const cx = customX ?? width * (0.18 + Math.random() * 0.64);
      const cy = customY ?? height * (0.16 + Math.random() * 0.44);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const spokes = intensity === 'celebration' ? 28 : 20;
      const baseSpeed = intensity === 'celebration' ? 1.55 + Math.random() * 1.15 : 1.15 + Math.random() * 0.7;

      // Delicate dotted ring burst matching the video aesthetic
      for (let i = 0; i < spokes; i++) {
        const angle = (Math.PI * 2 * i) / spokes + (Math.random() - 0.5) * 0.08;
        const speed = baseSpeed * (0.88 + Math.random() * 0.24);
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.92,
          decay: 0.0085 + Math.random() * 0.005,
          size: Math.random() * 1.2 + 0.9,
          color,
        });
      }
      // Subtle inner ring
      const innerCount = Math.floor(spokes * 0.55);
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount;
        const speed = baseSpeed * 0.48;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.75,
          decay: 0.011 + Math.random() * 0.006,
          size: 0.85,
          color,
        });
      }
    };

    spawnBurstRef.current = spawnRingBurst;

    const timers: number[] = [];
    resize();
    if (active) {
      spawnRingBurst(width * 0.28, height * 0.26);
      timers.push(window.setTimeout(() => spawnRingBurst(width * 0.72, height * 0.22), 260));
      timers.push(window.setTimeout(() => spawnRingBurst(width * 0.52, height * 0.34), 680));
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      timer += 1;
      const interval = intensity === 'celebration' ? 58 : 130;
      if (active && timer % interval === 0) {
        spawnRingBurst();
      }

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.014;
        p.alpha -= p.decay;

        if (p.alpha <= 0.01) {
          list.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    window.addEventListener('resize', resize);
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, intensity]);

  useEffect(() => {
    if (burstTrigger <= 0) return;
    spawnBurstRef.current(window.innerWidth * 0.5, window.innerHeight * 0.42);
    const t1 = window.setTimeout(() => spawnBurstRef.current(window.innerWidth * 0.32, window.innerHeight * 0.32), 180);
    const t2 = window.setTimeout(() => spawnBurstRef.current(window.innerWidth * 0.68, window.innerHeight * 0.3), 340);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [burstTrigger]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
