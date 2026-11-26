import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowDown } from 'lucide-react';
import { AuraScene } from './components/three/AuraScene';
import { Navbar } from './components/Navbar';
import { HorizontalCarousel } from './components/HorizontalCarousel';
import { StudioSwitcherSection } from './components/StudioSwitcherSection';
import { AcousticWaveform } from './components/AcousticWaveform';
import { PreOrderModal } from './components/PreOrderModal';
import { ScrollChoreographyState, StudioLightingMode } from './types/scene';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [studioMode, setStudioMode] = useState<StudioLightingMode>('daylight');
  const [inStudioSection, setInStudioSection] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [preOrderOpen, setPreOrderOpen] = useState(false);
  const [calloutsVisible, setCalloutsVisible] = useState(false);

  const heroSectionRef = useRef<HTMLElement>(null);
  const revealSectionRef = useRef<HTMLElement>(null);
  const aiSectionRef = useRef<HTMLElement>(null);
  const studioSectionRef = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Refs for smooth GSAP flanking typography animations in Stage 2 & Stage 3
  const revealLeftTextRef = useRef<HTMLDivElement>(null);
  const revealRightTextRef = useRef<HTMLDivElement>(null);
  const aiCopyRef = useRef<HTMLDivElement>(null);

  // Shared zero-re-render mutable choreography state read by Three.js at 60fps
  const choreographyRef = useRef<ScrollChoreographyState>({
    heroExit: 0,
    revealProgress: 0,
    aiProgress: 0,
    carouselPresence: 0,
    studioPresence: 0,
    pointerX: 0,
    pointerY: 0,
    dragYaw: 0,
    dragPitch: 0,
    studioMode: 'daylight',
  });

  // Sync React studioMode -> Three.js ref
  useEffect(() => {
    choreographyRef.current.studioMode = studioMode;
  }, [studioMode]);

  // Pointer parallax tracking (subtle Hero tilt & subtle camera responsiveness)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      choreographyRef.current.pointerX = nx;
      choreographyRef.current.pointerY = ny;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Initialize Lenis smooth inertial scrolling + GSAP ScrollTrigger choreography
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lenis: Lenis | null = null;
    let rafCallback: ((time: number) => void) | null = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);
      rafCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // Stage 1 -> Stage 2 Transition (Daylight Hero to Deep Obsidian)
      if (heroSectionRef.current) {
        ScrollTrigger.create({
          trigger: heroSectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            choreographyRef.current.heroExit = self.progress;
            setPastHero(self.progress > 0.35);
          },
        });
      }

      // Stage 2: Dark Spotlight & 3D Hardware Reveal ("ISN'T JUST" / "EARBUDS")
      if (revealSectionRef.current) {
        ScrollTrigger.create({
          trigger: revealSectionRef.current,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            choreographyRef.current.revealProgress = self.progress;
            setCalloutsVisible(self.progress > 0.42 && self.progress < 0.98);
          },
        });

        if (revealLeftTextRef.current && revealRightTextRef.current) {
          gsap.fromTo(
            revealLeftTextRef.current,
            { x: -64, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: revealSectionRef.current,
                start: 'top 65%',
                end: 'top 15%',
                scrub: 0.6,
              },
            }
          );
          gsap.fromTo(
            revealRightTextRef.current,
            { x: 64, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: revealSectionRef.current,
                start: 'top 65%',
                end: 'top 15%',
                scrub: 0.6,
              },
            }
          );
        }
      }

      // Stage 3: "Powered by AI" & Dynamic Iridescent Glow
      if (aiSectionRef.current) {
        ScrollTrigger.create({
          trigger: aiSectionRef.current,
          start: 'top 78%',
          end: 'bottom 20%',
          scrub: true,
          onUpdate: (self) => {
            // Bell-like ramp in -> hold -> fade cleanly into Stage 4 carousel
            const p = self.progress;
            const rampIn = Math.min(1, p / 0.25);
            const rampOut = p > 0.8 ? Math.max(0, 1 - (p - 0.8) / 0.2) : 1;
            choreographyRef.current.aiProgress = Math.min(rampIn, rampOut);
          },
        });

        if (aiCopyRef.current) {
          gsap.fromTo(
            aiCopyRef.current,
            { y: 36, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: aiSectionRef.current,
                start: 'top 70%',
                end: 'top 25%',
                scrub: 0.6,
              },
            }
          );
        }
      }

      // Stage 5: Interactive Day/Night & Neon Glow Switcher
      if (studioSectionRef.current) {
        ScrollTrigger.create({
          trigger: studioSectionRef.current,
          start: 'top 80%',
          end: 'top 15%',
          scrub: true,
          onUpdate: (self) => {
            choreographyRef.current.studioPresence = self.progress;
            setInStudioSection(self.progress > 0.45);
          },
          onLeaveBack: () => {
            choreographyRef.current.studioPresence = 0;
            setInStudioSection(false);
          },
        });
      }
    });

    // Ensure ScrollTrigger calculates pin heights cleanly once fonts settle
    const refreshTimeout = window.setTimeout(() => ScrollTrigger.refresh(), 150);

    return () => {
      window.clearTimeout(refreshTimeout);
      ctx.revert();
      if (rafCallback) {
        gsap.ticker.remove(rafCallback);
      }
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleCarouselPresence = useCallback((presence: number) => {
    choreographyRef.current.carouselPresence = presence;
  }, []);

  const handleStudioDrag = useCallback((dx: number, dy: number) => {
    choreographyRef.current.dragYaw += dx;
    choreographyRef.current.dragPitch = Math.max(
      -0.32,
      Math.min(0.32, choreographyRef.current.dragPitch + dy)
    );
  }, []);

  const handleNavigate = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0, duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  // Top navbar theme matches the exact underlying stage
  const isNavDark = inStudioSection ? studioMode === 'neon-night' : pastHero;

  return (
    <div className="relative min-h-screen w-full">
      {/* Persistent Fixed 3D WebGL Canvas (60fps procedural hardware & lighting choreography) */}
      <AuraScene choreographyRef={choreographyRef} />

      {/* Minimal Top Navigation Bar */}
      <Navbar
        isDarkTheme={isNavDark}
        onNavigate={handleNavigate}
        onOpenPreOrder={() => setPreOrderOpen(true)}
      />

      <main className="relative z-20">
        {/* =====================================================================
            STAGE 1: TOP-DOWN DAYLIGHT HERO SECTION
           ===================================================================== */}
        <section
          id="hero"
          ref={heroSectionRef}
          className="relative min-h-screen w-full flex flex-col justify-between architectural-grid-light text-[#111214] overflow-hidden"
        >
          {/* Subtle architectural axis tick marks */}
          <div
            className="pointer-events-none absolute inset-x-0 top-20 h-px bg-[#111214]/[0.07]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#111214]/[0.05] hidden lg:block"
            aria-hidden="true"
          />

          {/* Left-Aligned Massive Hero Headline */}
          <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 pt-24 sm:pt-28 md:pt-32">
            <div className="max-w-xl">
              <p className="font-mono text-xs text-[#111214]/55 tracking-wider mb-4">
                Series 01 &middot; Grade 5 Titanium
              </p>
              <h1 className="text-[clamp(3.6rem,9.2vw,8.4rem)] font-extrabold tracking-[-0.055em] leading-[0.88] text-[#111214]">
                AURA
                <br />
                PRO
              </h1>
              <p className="mt-6 text-sm sm:text-base text-[#111214]/70 max-w-sm leading-relaxed">
                Adaptive acoustic intelligence sculpted from solid brushed titanium with zero-latency neural silence.
              </p>
            </div>
          </div>

          {/* Bottom Row: Glassmorphic Award Badge (Bottom-Left) + Scroll Cue (Bottom-Right) */}
          <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 pb-8 sm:pb-12 pt-28 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
            <div className="rounded-xl bg-[#F4F3EF]/85 border border-[#111214]/12 px-4 py-3 max-w-md shadow-xs">
              <p className="font-mono text-[10px] sm:text-[11px] font-medium tracking-[0.12em] uppercase text-[#111214]/80 leading-relaxed">
                DESIGNED BY THE AWARD-WINNING ACOUSTIC STUDIO &bull; AI ADAPTIVE SOUND
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('reveal')}
              className="group inline-flex items-center gap-3 text-xs font-mono tracking-wider text-[#111214]/65 hover:text-[#111214] transition-colors cursor-pointer"
            >
              <span>Scroll to reveal</span>
              <span className="w-9 h-9 rounded-full border border-[#111214]/20 flex items-center justify-center group-hover:border-[#111214] transition-colors">
                <ArrowDown className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </section>

        {/* =====================================================================
            STAGE 2: DARK SPOTLIGHT & 3D HARDWARE REVEAL ("ISN'T JUST EARBUDS")
           ===================================================================== */}
        <section
          id="reveal"
          ref={revealSectionRef}
          className="relative h-[185vh] w-full text-[#F5F4F0]"
        >
          <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden">
            <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14">
              {/* Split Flanking Monumental Typography */}
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
                {/* Left Flank: "ISN'T JUST" */}
                <div
                  ref={revealLeftTextRef}
                  className="lg:col-span-4 text-left will-change-transform"
                >
                  <p className="font-mono text-[11px] text-[#F5F4F0]/45 tracking-wider mb-3">
                    01 &middot; Acoustic Hardware
                  </p>
                  <h2 className="text-4xl sm:text-6xl xl:text-7xl font-extrabold tracking-[-0.045em] leading-[0.94] uppercase">
                    ISN&apos;T
                    <br />
                    JUST
                  </h2>
                </div>

                {/* Unobstructed Center Space for Opening Case & Levitating Earbuds */}
                <div className="hidden lg:block lg:col-span-4 h-[340px]" />

                {/* Right Flank: "EARBUDS" */}
                <div
                  ref={revealRightTextRef}
                  className="lg:col-span-4 text-left lg:text-right will-change-transform mt-52 sm:mt-64 lg:mt-0"
                >
                  <h2 className="text-4xl sm:text-6xl xl:text-7xl font-extrabold tracking-[-0.045em] leading-[0.94] uppercase">
                    EARBUDS
                  </h2>
                  <p className="mt-3 text-sm text-[#F5F4F0]/60 lg:ml-auto max-w-xs leading-relaxed">
                    Precision magnetic lid articulation reveals dual levitating acoustic chambers machined to 0.01mm tolerance.
                  </p>
                </div>
              </div>

              {/* Clean Technical Callout Lines Pointing to Drivers & Dual-Mic Array */}
              <div
                className={`mt-10 lg:mt-16 grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-40 max-w-5xl mx-auto transition-all duration-500 ${
                  calloutsVisible
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-4 pointer-events-none'
                }`}
              >
                {/* Left Callout -> Titanium Drivers */}
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#00F0FF]">
                        11mm Titanium Drivers
                      </span>
                      <svg
                        className="hidden lg:block flex-1 h-4 text-white/30"
                        viewBox="0 0 120 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M0 12 H88 L112 2"
                          stroke="currentColor"
                          strokeWidth="1"
                        />
                        <circle cx="114" cy="2" r="2.2" fill="#00F0FF" />
                      </svg>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F5F4F0]/65 leading-relaxed max-w-xs">
                      Custom ultra-stiff titanium-beryllium diaphragm delivers distortion-free 5 Hz &ndash; 40 kHz studio response.
                    </p>
                  </div>
                </div>

                {/* Right Callout -> Dual-Mic Array */}
                <div className="flex items-start gap-4 sm:text-right">
                  <div className="flex-1">
                    <div className="flex items-center sm:justify-end gap-3 mb-2">
                      <svg
                        className="hidden lg:block flex-1 h-4 text-white/30"
                        viewBox="0 0 120 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="6" cy="2" r="2.2" fill="#8A2BE2" />
                        <path
                          d="M8 2 L32 12 H120"
                          stroke="currentColor"
                          strokeWidth="1"
                        />
                      </svg>
                      <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#C39CFF]">
                        Dual-Mic Beamforming Array
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F5F4F0]/65 leading-relaxed max-w-xs sm:ml-auto">
                      Feed-forward and internal feedback microphones isolate your voice while canceling environmental noise.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            STAGE 3: "POWERED BY AI" & DYNAMIC IRIDESCENT GLOW
           ===================================================================== */}
        <section
          id="neural-ai"
          ref={aiSectionRef}
          className="relative h-[160vh] w-full text-[#F5F4F0]"
        >
          <div className="sticky top-0 h-screen w-full flex flex-col justify-between py-20 sm:py-24 overflow-hidden">
            {/* Top Centered Headline + Subtitle (leaves center viewport wide open for levitating earbuds + iridescent aura) */}
            <div
              ref={aiCopyRef}
              className="mx-auto w-full max-w-3xl px-6 text-center pt-4 will-change-transform"
            >
              <p className="font-mono text-xs tracking-[0.16em] uppercase text-[#00F0FF] mb-3">
                Neural Acoustic Engine
              </p>
              <h2 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.04em] leading-[0.98] text-balance">
                Powered by AI
              </h2>
              <p className="mt-4 text-sm sm:text-lg text-[#F5F4F0]/75 max-w-xl mx-auto leading-relaxed">
                Real-time neural noise cancellation that adapts 48,000 times per second.
              </p>
            </div>

            {/* Bottom Simulated Acoustic Frequency Wave Strip */}
            <div className="mx-auto w-full max-w-2xl px-6 pb-2">
              <div className="h-14 sm:h-16 w-full mb-4">
                <AcousticWaveform variant="iridescent" />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] sm:text-xs text-[#F5F4F0]/60 tabular-nums">
                <span>
                  <strong className="text-[#00F0FF] font-medium">48,000 Hz</strong> Neural Sampling
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>
                  <strong className="text-[#C39CFF] font-medium">0.02 ms</strong> Phase Adaptation
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>
                  <strong className="text-[#FF8C3B] font-medium">&minus;48 dB</strong> Active Attenuation
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            STAGE 4: HORIZONTAL SCROLL CARD CAROUSEL ("SO COMPACT, it's weightless")
           ===================================================================== */}
        <HorizontalCarousel onCarouselPresenceChange={handleCarouselPresence} />

        {/* =====================================================================
            STAGE 5: INTERACTIVE DAY/NIGHT & NEON GLOW SWITCHER + ACOUSTIC FORMULA
           ===================================================================== */}
        <StudioSwitcherSection
          sectionRef={studioSectionRef}
          mode={studioMode}
          onModeChange={setStudioMode}
          onDragDelta={handleStudioDrag}
          onOpenPreOrder={() => setPreOrderOpen(true)}
        />
      </main>

      {/* Functional Pre-Order Modal */}
      <PreOrderModal
        isOpen={preOrderOpen}
        onClose={() => setPreOrderOpen(false)}
      />
    </div>
  );
}
