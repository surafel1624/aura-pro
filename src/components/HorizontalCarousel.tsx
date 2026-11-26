import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FEATURE_CARDS } from '../types/scene';

gsap.registerPlugin(ScrollTrigger);

interface HorizontalCarouselProps {
  onCarouselPresenceChange: (presence: number) => void;
}

export function HorizontalCarousel({ onCarouselPresenceChange }: HorizontalCarouselProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Compute and apply true cover-flow depth scaling (center: scale 1.08 / opacity 1; neighbors: scale 0.9 / dimmed)
  const updateCoverFlow = (progress: number) => {
    const count = FEATURE_CARDS.length;
    const exactIndex = progress * (count - 1);
    const nearest = Math.round(exactIndex);
    setActiveIndex((prev) => (prev === nearest ? prev : nearest));

    cardRefs.current.forEach((cardEl, idx) => {
      if (!cardEl) return;
      const dist = Math.abs(idx - exactIndex);
      const clamped = Math.min(dist, 1.5);
      // Center card -> 1.08, adjacent (dist = 1) -> 0.90, further -> 0.85
      const scale = dist <= 1 ? 1.08 - dist * 0.18 : Math.max(0.85, 0.9 - (clamped - 1) * 0.1);
      const opacity = dist <= 1 ? 1.0 - dist * 0.48 : Math.max(0.32, 0.52 - (clamped - 1) * 0.35);
      const yOffset = Math.min(dist, 1) * 14;

      cardEl.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      cardEl.style.opacity = opacity.toFixed(3);
    });
  };

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      const getScrollDistance = () => {
        const cards = cardRefs.current.filter(Boolean) as HTMLElement[];
        if (cards.length < 2) return 0;
        const first = cards[0];
        const last = cards[cards.length - 1];
        const firstCenter = first.offsetLeft + first.offsetWidth / 2;
        const lastCenter = last.offsetLeft + last.offsetWidth / 2;
        return Math.max(0, lastCenter - firstCenter);
      };

      const tween = gsap.to(track, {
        x: () => -getScrollDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.max(1600, getScrollDistance() * 1.35)}`,
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            updateCoverFlow(self.progress);
            // Smooth presence envelope so 3D scene stays tucked away while pinned
            const edgeFade =
              self.progress < 0.06
                ? self.progress / 0.06
                : self.progress > 0.94
                ? (1 - self.progress) / 0.06
                : 1;
            onCarouselPresenceChange(Math.max(0, Math.min(1, edgeFade)));
          },
          onEnter: () => onCarouselPresenceChange(1),
          onLeave: () => onCarouselPresenceChange(0),
          onEnterBack: () => onCarouselPresenceChange(1),
          onLeaveBack: () => onCarouselPresenceChange(0),
        },
      });

      scrollTriggerRef.current = tween.scrollTrigger || null;
      updateCoverFlow(0);
    }, section);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [onCarouselPresenceChange]);

  const scrollToCard = (targetIdx: number) => {
    const st = scrollTriggerRef.current;
    const clampedIdx = Math.max(0, Math.min(FEATURE_CARDS.length - 1, targetIdx));
    if (!st) return;
    const progress = clampedIdx / (FEATURE_CARDS.length - 1);
    const targetScrollY = st.start + (st.end - st.start) * progress;
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  };

  return (
    <section
      id="design"
      ref={sectionRef}
      className="relative z-20 min-h-screen w-full bg-[#0B0C0E] text-[#F5F4F0] flex flex-col justify-between overflow-hidden architectural-grid-dark py-20 sm:py-24"
    >
      {/* Header Row */}
      <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs text-[#F5F4F0]/50 tracking-wider mb-3">
            Industrial Architecture &middot; 05 Core Pillars
          </p>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.04] text-balance">
            <span className="uppercase">SO COMPACT, </span>
            <span className="font-serif italic font-normal text-[#E8E6E1]">
              it&apos;s weightless
            </span>
          </h2>
        </div>

        {/* Clean index readout + accessible prev/next controls */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="font-mono text-xs text-[#F5F4F0]/60 tabular-nums">
            <span className="text-[#F5F4F0] font-medium">
              0{activeIndex + 1}
            </span>
            <span className="mx-1.5 text-[#F5F4F0]/30">/</span>
            <span>0{FEATURE_CARDS.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous feature card"
              className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-[#F5F4F0] hover:border-[#00F0FF] hover:text-[#00F0FF] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex + 1)}
              disabled={activeIndex === FEATURE_CARDS.length - 1}
              aria-label="Next feature card"
              className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-[#F5F4F0] hover:border-[#00F0FF] hover:text-[#00F0FF] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Cover-Flow Track */}
      <div className="relative w-full flex-1 flex items-center my-8 sm:my-10">
        <div
          ref={trackRef}
          className="flex items-center gap-7 sm:gap-10 md:gap-14 will-change-transform"
          style={{
            paddingLeft: 'calc(50vw - min(340px, 78vw) / 2)',
            paddingRight: 'calc(50vw - min(340px, 78vw) / 2)',
          }}
        >
          {FEATURE_CARDS.map((card, idx) => {
            const isActive = idx === activeIndex;
            const imgFailed = failedImages[card.id];

            return (
              <button
                key={card.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => scrollToCard(idx)}
                className="group relative text-left shrink-0 w-[min(340px,78vw)] sm:w-[370px] lg:w-[400px] h-[450px] sm:h-[490px] lg:h-[520px] rounded-2xl overflow-hidden border border-white/10 bg-[#14161A] will-change-transform focus-visible:outline-2 focus-visible:outline-[#00F0FF] focus-visible:outline-offset-4 cursor-pointer"
              >
                {/* Media Layer with Resilient Fallback */}
                {!imgFailed ? (
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [card.id]: true }))
                    }
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 30% 25%, ${card.accent}22, #14161A 70%)`,
                    }}
                  >
                    <span className="font-mono text-4xl text-white/15">{card.index}</span>
                  </div>
                )}

                {/* Measured Scrim for Guaranteed WCAG AA Legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/55 to-[#0B0C0E]/15" />

                {/* Subtle active hairline highlight */}
                <div
                  className={`absolute inset-0 rounded-2xl transition-opacity duration-300 pointer-events-none border ${
                    isActive ? 'border-white/25 opacity-100' : 'border-transparent opacity-0'
                  }`}
                />

                {/* Card Copy Content */}
                <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-between">
                  {/* Top quiet unboxed metadata (Zero-Pill Discipline) */}
                  <div className="flex items-center justify-between text-xs font-mono text-[#F5F4F0]/75">
                    <span className="tabular-nums">{card.index}</span>
                    <span className="text-[#F5F4F0]/60 tabular-nums">{card.metric}</span>
                  </div>

                  {/* Bottom editorial typography */}
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F5F4F0]">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#F5F4F0]/75">
                      {card.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Minimal Track Progress Rail */}
      <div className="mx-auto w-full max-w-[1440px] px-6 sm:px-10 md:px-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          {FEATURE_CARDS.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              onClick={() => scrollToCard(idx)}
              aria-label={`View ${card.title}`}
              className="h-8 flex-1 flex items-center cursor-pointer group"
            >
              <span
                className={`block w-full h-[2px] transition-all duration-300 ${
                  idx === activeIndex
                    ? 'bg-[#00F0FF]'
                    : idx < activeIndex
                    ? 'bg-white/45'
                    : 'bg-white/15 group-hover:bg-white/30'
                }`}
              />
            </button>
          ))}
        </div>
        <span className="hidden sm:inline font-mono text-xs text-[#F5F4F0]/45">
          Scroll to glide &middot; Click any card to focus
        </span>
      </div>
    </section>
  );
}
