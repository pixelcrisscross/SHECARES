import { useEffect, useRef } from 'react';

interface LiveWaveDividerProps {
  boosted: boolean;
}

export function LiveWaveDivider({ boosted }: LiveWaveDividerProps) {
  const pathRef = useRef<SVGPathElement>(null);
  const boostedRef = useRef(boosted);
  boostedRef.current = boosted;

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let speed = 1;
    let phase = 0;
    let rafId = 0;
    let frame = 0;

    const draw = () => {
      const target = boostedRef.current ? 2.5 : 1;
      speed += (target - speed) * 0.06;
      phase += 0.018 * speed;

      let d = 'M0 43';
      for (let x = 0; x <= 1200; x += 12) {
        const y =
          43 +
          Math.sin(x * 0.014 + phase) * 13 * Math.sin(x * 0.0035 + phase * 0.4) +
          Math.sin(x * 0.032 + phase * 1.7) * 5;
        d += ` L${x} ${y.toFixed(2)}`;
      }
      pathEl.setAttribute('d', d);
    };

    draw();
    if (reduced) return;

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) return;
      frame++;
      if (frame % 2 === 0) draw();
    };
    rafId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="sc-wave-div" aria-hidden="true">
      <svg viewBox="0 0 1200 86" preserveAspectRatio="none" className="block h-full w-full">
        <defs>
          <linearGradient id="scWaveGrad" x1="0" x2="1">
            <stop offset="0%" stopColor="#FF4D79" />
            <stop offset="50%" stopColor="#FF7A9C" />
            <stop offset="100%" stopColor="#14B8A6" />
          </linearGradient>
        </defs>
        <path
          ref={pathRef}
          d="M0 43 L1200 43"
          fill="none"
          stroke="url(#scWaveGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
