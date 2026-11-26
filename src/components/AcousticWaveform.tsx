import { useEffect, useRef } from 'react';

interface AcousticWaveformProps {
  variant: 'iridescent' | 'phase-cancel';
  active?: boolean;
  className?: string;
}

/**
 * Lightweight 60fps HTML5 2D canvas acoustic visualizer.
 * - 'iridescent': 3-band Cyan/Violet/Amber harmonic wave for Stage 3 "Powered by AI"
 * - 'phase-cancel': Ambient noise vs inverted neural anti-phase wave for Stage 5 Neon Night Mode
 */
export function AcousticWaveform({
  variant,
  active = true,
  className = '',
}: AcousticWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTime = performance.now();

    const draw = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, Math.floor(rect.width));
      const h = Math.max(40, Math.floor(rect.height));

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const midY = h / 2;

      if (variant === 'iridescent') {
        const bands = [
          { color: 'rgba(0, 240, 255, 0.85)', amp: h * 0.28, freq: 0.022, speed: 3.1, phase: 0 },
          { color: 'rgba(138, 43, 226, 0.78)', amp: h * 0.22, freq: 0.031, speed: -2.4, phase: 1.4 },
          { color: 'rgba(255, 107, 0, 0.65)', amp: h * 0.16, freq: 0.017, speed: 2.0, phase: 2.7 },
        ];

        for (const band of bands) {
          ctx.beginPath();
          ctx.strokeStyle = band.color;
          ctx.lineWidth = 1.5;

          for (let x = 0; x <= w; x += 3) {
            const normX = x / w;
            const envelope = Math.sin(normX * Math.PI);
            const y =
              midY +
              (Math.sin(x * band.freq + elapsed * band.speed + band.phase) * 0.65 +
                Math.sin(x * band.freq * 2.1 - elapsed * band.speed * 0.8) * 0.35) *
                band.amp *
                envelope;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        // Phase cancellation: Ambient noise (muted dashed), Neural anti-phase (cyan), Residual (flat violet)
        // Baseline
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(245, 244, 240, 0.12)';
        ctx.lineWidth = 1;
        ctx.moveTo(0, midY);
        ctx.lineTo(w, midY);
        ctx.stroke();

        // Ambient external noise
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 107, 0, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        for (let x = 0; x <= w; x += 3) {
          const env = Math.sin((x / w) * Math.PI);
          const n =
            (Math.sin(x * 0.035 + elapsed * 3.8) * 0.65 +
              Math.cos(x * 0.072 - elapsed * 2.1) * 0.35) *
            (h * 0.34) *
            env;
          if (x === 0) ctx.moveTo(x, midY + n);
          else ctx.lineTo(x, midY + n);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Neural inverted anti-phase wave (-Ψ)
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x <= w; x += 3) {
          const env = Math.sin((x / w) * Math.PI);
          const n =
            (Math.sin(x * 0.035 + elapsed * 3.8) * 0.65 +
              Math.cos(x * 0.072 - elapsed * 2.1) * 0.35) *
            (h * 0.34) *
            env;
          if (x === 0) ctx.moveTo(x, midY - n);
          else ctx.lineTo(x, midY - n);
        }
        ctx.stroke();

        // Residual attenuated silence (-48 dB)
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(138, 43, 226, 0.9)';
        ctx.lineWidth = 1.75;
        for (let x = 0; x <= w; x += 4) {
          const env = Math.sin((x / w) * Math.PI);
          const residual = Math.sin(x * 0.09 + elapsed * 6.0) * 1.6 * env;
          if (x === 0) ctx.moveTo(x, midY + residual);
          else ctx.lineTo(x, midY + residual);
        }
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [variant, active]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
}
