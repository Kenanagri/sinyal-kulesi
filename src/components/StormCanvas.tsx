import React, { useEffect, useRef } from 'react';

interface StormCanvasProps {
  intensity: number; // 0 (calm) .. 1 (heavy storm)
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export const StormCanvas: React.FC<StormCanvasProps> = ({ intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    const drops: Drop[] = Array.from({ length: 72 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 18,
      speed: 0.45 + Math.random() * 0.55,
      alpha: 0.12 + Math.random() * 0.22,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.clearRect(0, 0, width, height);
      const storm = intensityRef.current;
      const activeCount = Math.floor(24 + storm * 48);
      const slant = 0.18 + storm * 0.22;

      ctx.lineWidth = 1;
      for (let i = 0; i < activeCount; i++) {
        const d = drops[i];
        d.y += d.speed * (0.7 + storm * 0.85) * dt;
        d.x -= d.speed * slant * 0.3 * dt;
        if (d.y > 1.08) {
          d.y = -0.06;
          d.x = Math.random() * 1.15;
        }
        if (d.x < -0.08) {
          d.x = 1.05;
        }

        const px = d.x * width;
        const py = d.y * height;
        const dx = -d.len * slant;
        const dy = d.len * (0.85 + storm * 0.4);
        ctx.strokeStyle =
          storm > 0.65
            ? `rgba(245, 198, 120, ${d.alpha * (0.5 + storm * 0.6)})`
            : `rgba(186, 204, 219, ${d.alpha * (0.45 + storm * 0.55)})`;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dx, py + dy);
        ctx.stroke();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
};
