import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { StudioLightingMode } from '../types/scene';
import { AcousticWaveform } from './AcousticWaveform';

interface StudioSwitcherSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  mode: StudioLightingMode;
  onModeChange: (mode: StudioLightingMode) => void;
  onDragDelta: (dx: number, dy: number) => void;
  onOpenPreOrder: () => void;
}

export function StudioSwitcherSection({
  sectionRef,
  mode,
  onModeChange,
  onDragDelta,
  onOpenPreOrder,
}: StudioSwitcherSectionProps) {
  const isNeon = mode === 'neon-night';
  const [liveDb, setLiveDb] = useState(-48.0);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  // Live subtle real-time decibel telemetry oscillation in Neon Night Mode
  useEffect(() => {
    if (!isNeon) return;
    const interval = window.setInterval(() => {
      const jitter = (Math.random() - 0.5) * 0.6;
      setLiveDb(Number((-48.0 + jitter).toFixed(1)));
    }, 320);
    return () => window.clearInterval(interval);
  }, [isNeon]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = (e.clientX - lastPointerRef.current.x) * 0.0055;
    const dy = (e.clientY - lastPointerRef.current.y) * 0.003;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    onDragDelta(dx, dy);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <section
      id="studio"
      ref={sectionRef}
      className={`relative z-20 min-h-screen w-full flex flex-col justify-between transition-colors duration-700 ${
        isNeon ? 'text-[#F5F4F0]' : 'text-[#111214]'
      }`}
    >
      {/* Interactive 3D Drag Inspection Layer (sits behind UI buttons, lets user rotate desk setup) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
        aria-label="Drag horizontally to inspect the 3D AURA PRO charging case and earbuds"
      />

      {/* Top Editorial Header & Neon Acoustic Formula Overlay */}
      <div className="relative z-10 pointer-events-none mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 pt-24 sm:pt-28">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
          {/* Left Headline */}
          <div className="max-w-lg">
            <p
              className={`font-mono text-xs tracking-wider mb-3 transition-colors duration-500 ${
                isNeon ? 'text-[#00F0FF]' : 'text-[#111214]/55'
              }`}
            >
              {isNeon ? 'Acoustic Telemetry Studio · Neon Night' : 'Architectural Studio · Daylight'}
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.04] text-balance">
              {isNeon ? 'Silence, solved mathematically.' : 'Sculpted for natural light.'}
            </h2>
            <p
              className={`mt-3 text-sm sm:text-base leading-relaxed max-w-md transition-colors duration-500 ${
                isNeon ? 'text-[#F5F4F0]/65' : 'text-[#111214]/65'
              }`}
            >
              {isNeon
                ? 'Active cyan-violet optical telemetry rings sync with the neural processor to cancel ambient pressure waves in real time.'
                : 'Bead-blasted Grade 5 titanium rests seamlessly on architectural stone with understated matte reflections. Drag to inspect.'}
            </p>
          </div>

          {/* Right Live Mathematical Acoustic Equation & Telemetry Overlay (Revealed in Neon Night Mode) */}
          <div
            className={`w-full lg:w-[440px] transition-all duration-500 ${
              isNeon
                ? 'opacity-100 translate-y-0 pointer-events-auto'
                : 'opacity-0 -translate-y-3 pointer-events-none'
            }`}
            aria-hidden={!isNeon}
          >
            <div className="rounded-2xl bg-[#0B0C0E]/88 border border-[#00F0FF]/25 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3.5">
                <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#F5F4F0]/60">
                  Fourier Neural Cancellation
                </span>
                <span className="font-mono text-xs font-medium text-[#00F0FF] tabular-nums">
                  {liveDb.toFixed(1)} dB ANC ACTIVE
                </span>
              </div>

              {/* Exact Mathematical Equation Overlay */}
              <div className="py-5 text-center">
                <p className="font-mono text-base sm:text-lg tracking-tight text-[#F5F4F0]">
                  A(f) = <span className="text-[#00F0FF]">&int;</span>{' '}
                  &Psi;<sub className="text-xs text-[#8A2BE2]">neural</sub>(t) &middot; e
                  <sup className="text-xs text-[#FF6B00]">&minus;i&omega;t</sup> dt
                </p>
              </div>

              {/* Live Phase-Cancellation Wave Visualizer */}
              <div className="h-16 w-full rounded-lg bg-white/[0.03] border border-white/[0.06] overflow-hidden px-2">
                <AcousticWaveform variant="phase-cancel" active={isNeon} />
              </div>

              {/* Quiet Unboxed Telemetry Strip */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#F5F4F0]/55 tabular-nums">
                <span>48,000 Hz DSP</span>
                <span aria-hidden="true">&middot;</span>
                <span>&minus;48 dB Peak Attenuation</span>
                <span aria-hidden="true">&middot;</span>
                <span>0.02 ms Phase Lock</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Center Unified Interactive Daylight / Neon Night Switcher */}
      <div className="relative z-10 pointer-events-none mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 pb-10 sm:pb-12 pt-44 sm:pt-56">
        <div className="flex flex-col items-center gap-5">
          {/* Interactive Day / Neon Night Mode Toggle Dock */}
          <div
            role="group"
            aria-label="Studio lighting mode"
            className={`pointer-events-auto inline-flex items-center p-1.5 rounded-full border transition-colors duration-500 ${
              isNeon
                ? 'bg-[#12141A]/95 border-white/15'
                : 'bg-[#F3F2EE]/95 border-[#111214]/12'
            }`}
          >
            <button
              type="button"
              onClick={() => onModeChange('daylight')}
              aria-pressed={!isNeon}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                !isNeon
                  ? 'bg-[#111214] text-[#F5F4F0] shadow-sm'
                  : 'text-[#F5F4F0]/65 hover:text-[#F5F4F0]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Daylight Mode</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('neon-night')}
              aria-pressed={isNeon}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isNeon
                  ? 'bg-[#00F0FF] text-[#0B0C0E] shadow-sm'
                  : 'text-[#111214]/65 hover:text-[#111214]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Neon Night Mode</span>
            </button>
          </div>

          <p
            className={`font-mono text-[11px] tracking-wide transition-colors duration-500 ${
              isNeon ? 'text-[#F5F4F0]/45' : 'text-[#111214]/50'
            }`}
          >
            Drag canvas to rotate &middot; Toggle studio environment above
          </p>
        </div>

        {/* Quiet Editorial Footer */}
        <footer
          className={`pointer-events-auto mt-14 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs transition-colors duration-500 ${
            isNeon
              ? 'border-white/10 text-[#F5F4F0]/55'
              : 'border-[#111214]/10 text-[#111214]/60'
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="font-bold tracking-[0.22em] uppercase text-current">
              AURA PRO
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>Acoustic Research &amp; Industrial Design</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenPreOrder}
              className={`font-medium underline underline-offset-4 transition-colors cursor-pointer ${
                isNeon ? 'hover:text-[#00F0FF]' : 'hover:text-[#111214]'
              }`}
            >
              Reserve Batch 01 ($349)
            </button>
            <span className="font-mono text-[11px] opacity-70">&copy; 2026 AURA PRO</span>
          </div>
        </footer>
      </div>
    </section>
  );
}
