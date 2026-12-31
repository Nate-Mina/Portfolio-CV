import React, { useEffect, useRef } from 'react';

interface FrequencyVisualizerProps {
  isPlaying: boolean;
  isDarkMode: boolean;
  barCount?: number;
  height?: number;
  className?: string;
}

export const FrequencyVisualizer: React.FC<FrequencyVisualizerProps> = ({
  isPlaying,
  isDarkMode,
  barCount = 36,
  height = 56,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsRef = useRef<number[]>([]);
  const peaksRef = useRef<number[]>([]);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    if (barsRef.current.length !== barCount) {
      barsRef.current = Array.from({ length: barCount }, () => 0.08);
      peaksRef.current = Array.from({ length: barCount }, () => 0.1);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(120, Math.floor(rect.width));
      const targetHeight = Math.max(24, Math.floor(height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== width * dpr || canvas.height !== targetHeight * dpr) {
        canvas.width = width * dpr;
        canvas.height = targetHeight * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, targetHeight);

      if (isPlaying && !prefersReducedMotion) {
        phaseRef.current += 0.07;
      } else {
        phaseRef.current += 0.012;
      }

      const t = phaseRef.current;
      const gap = Math.max(2, Math.floor(width / (barCount * 4.5)));
      const totalGap = gap * (barCount - 1);
      const barWidth = Math.max(2, (width - totalGap) / barCount);

      const gradient = ctx.createLinearGradient(0, targetHeight, 0, 0);
      if (isDarkMode) {
        gradient.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
        gradient.addColorStop(0.55, 'rgba(34, 211, 238, 0.85)');
        gradient.addColorStop(1, 'rgba(167, 139, 250, 0.95)');
      } else {
        gradient.addColorStop(0, 'rgba(8, 145, 178, 0.35)');
        gradient.addColorStop(0.6, 'rgba(6, 182, 212, 0.85)');
        gradient.addColorStop(1, 'rgba(124, 58, 237, 0.9)');
      }

      // Musical pulse envelope simulating bass kick, vocal mids, and high shimmer
      const kickPulse = isPlaying ? Math.pow((Math.sin(t * 2.15) + 1) * 0.5, 2.2) : 0;
      const groovePulse = isPlaying ? (Math.sin(t * 1.13 + 0.7) + 1) * 0.5 : 0;

      for (let i = 0; i < barCount; i++) {
        const norm = i / Math.max(1, barCount - 1);
        const centerWeight = 1 - Math.abs(norm - 0.38) * 1.1;

        let target = 0.08 + 0.05 * Math.sin(t * 1.2 + i * 0.35);
        if (isPlaying) {
          const lowBand = (1 - Math.min(1, norm * 2.1)) * (0.35 + kickPulse * 0.58);
          const midBand =
            Math.max(0, centerWeight) *
            (0.28 + 0.36 * Math.abs(Math.sin(t * 2.4 + i * 0.48)) + groovePulse * 0.22);
          const highBand =
            Math.max(0, norm - 0.35) *
            (0.18 + 0.42 * Math.abs(Math.sin(t * 3.7 - i * 0.85)));
          const shimmer = 0.1 * Math.abs(Math.sin(t * 5.2 + i * 1.37));
          target = Math.min(0.96, Math.max(0.1, lowBand * 0.65 + midBand * 0.7 + highBand * 0.55 + shimmer));
        }

        const current = barsRef.current[i] ?? 0.08;
        const speed = target > current ? 0.28 : 0.12;
        const next = prefersReducedMotion && isPlaying ? Math.max(0.22, centerWeight * 0.68) : current + (target - current) * speed;
        barsRef.current[i] = next;

        const peak = peaksRef.current[i] ?? next;
        const nextPeak = next >= peak ? next : Math.max(next, peak - 0.012);
        peaksRef.current[i] = nextPeak;

        const x = i * (barWidth + gap);
        const barH = Math.max(3, next * (targetHeight - 6));
        const y = targetHeight - barH;
        const radius = Math.min(3, barWidth / 2);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(x, y + radius);
        ctx.arcTo(x, y, x + barWidth, y, radius);
        ctx.arcTo(x + barWidth, y, x + barWidth, y + barH, radius);
        ctx.lineTo(x + barWidth, targetHeight);
        ctx.lineTo(x, targetHeight);
        ctx.closePath();
        ctx.fill();

        // Crisp peak cap
        if (isPlaying && nextPeak > 0.14) {
          const capY = Math.max(1, targetHeight - nextPeak * (targetHeight - 6) - 3);
          ctx.fillStyle = isDarkMode ? 'rgba(224, 242, 254, 0.85)' : 'rgba(14, 116, 144, 0.85)';
          ctx.fillRect(x, capY, barWidth, 2);
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, isDarkMode, barCount, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height }}
      className={`w-full block select-none ${className}`}
      aria-label={isPlaying ? 'Animated audio frequency visualizer' : 'Audio visualizer idle'}
      role="img"
    />
  );
};
