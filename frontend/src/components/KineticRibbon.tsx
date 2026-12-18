import { useEffect, useRef } from 'react';
import { TESTIMONIALS, WELLNESS_TIPS } from '../data/shecares';

export function KineticRibbon() {
  const rowARef = useRef<HTMLDivElement>(null);
  const rowBRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let offsetA = 0;
    let offsetB = 0;
    let dir = 1;
    let lastY = window.scrollY;
    let rafId = 0;

    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY + 1) dir = 1;
      else if (y < lastY - 1) dir = -1;
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) return;
      const elA = rowARef.current;
      const elB = rowBRef.current;
      if (!elA || !elB) return;

      const wA = elA.scrollWidth / 2;
      const wB = elB.scrollWidth / 2;
      if (!wA || !wB) return;

      offsetA -= 0.48 * dir;
      offsetB += 0.48 * dir;

      if (offsetA < -wA) offsetA += wA;
      if (offsetA > 0) offsetA -= wA;
      if (offsetB > 0) offsetB -= wB;
      if (offsetB < -wB) offsetB += wB;

      elA.style.transform = `translate3d(${offsetA.toFixed(2)}px, 0, 0)`;
      elB.style.transform = `translate3d(${offsetB.toFixed(2)}px, 0, 0)`;
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const repeatedTips = [...WELLNESS_TIPS, ...WELLNESS_TIPS];
  const repeatedTestimonials = [...TESTIMONIALS, ...TESTIMONIALS];

  return (
    <section aria-label="Wellness tips and patient feedback" className="relative z-[2] overflow-hidden py-14">
      <div className="mx-[-10vw] w-[120vw] -rotate-[1.8deg]">
        <div ref={rowARef} className="flex w-max gap-4 will-change-transform">
          {repeatedTips.map((tip, idx) => (
            <div
              key={`tip-${idx}`}
              className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-2xl border border-[var(--edge-hairline)] bg-[var(--glass)] px-5 py-3.5 text-sm font-medium text-[var(--text)] shadow-[var(--shadow)]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: idx % 2 === 0 ? 'var(--primary)' : 'var(--secondary)' }}
              />
              {tip}
            </div>
          ))}
        </div>

        <div ref={rowBRef} className="mt-4 flex w-max gap-4 will-change-transform">
          {repeatedTestimonials.map((item, idx) => (
            <div
              key={`quote-${idx}`}
              className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-2xl border border-[var(--edge-hairline)] bg-[var(--glass)] px-5 py-3.5 text-sm text-[var(--muted)] shadow-[var(--shadow)]"
            >
              <span className="text-[var(--text)]">&ldquo;{item.quote}&rdquo;</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--primary)]">{item.author}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
