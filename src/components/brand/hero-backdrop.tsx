import type { CSSProperties } from 'react';
import { BlueprintFrame, EXPLODED_VIEWBOX, ExplodedParts } from './exploded-diagram';
import { CANARY } from './mark-geometry';

/*
 * Animated backdrop for the black home hero (styles: .hero-fx in globals.css):
 * drifting canary glows, a perspective road grid rolling towards the viewer,
 * occasional speed streaks and, on wide screens, the exploded parts diagram of
 * the bike, whose numbered parts slowly come apart and back together like the
 * catalogue's diagram plates. Decorative only: pure CSS, no client JS, and
 * still when the system asks for reduced motion.
 */

type Vars = CSSProperties & Record<`--${string}`, string>;

const STREAKS: Vars[] = [
  { top: '22%', width: '260px', '--hfx-dur': '9s', animationDelay: '0.6s' },
  { top: '48%', width: '180px', '--hfx-dur': '11s', animationDelay: '3.4s' },
  { top: '67%', width: '320px', '--hfx-dur': '8s', animationDelay: '5.2s' },
  { top: '35%', width: '140px', '--hfx-dur': '12s', animationDelay: '7.8s' },
];

export function HeroBackdrop() {
  return (
    <div className="hero-fx" aria-hidden="true">
      <div className="hfx-aurora hfx-aurora-1" />
      <div className="hfx-aurora hfx-aurora-2" />
      <div className="hfx-floor">
        <div className="hfx-floor-plane" />
      </div>
      {STREAKS.map((style, i) => (
        <span key={i} className="hfx-streak" style={style} />
      ))}

      <svg className="hfx-diagram" viewBox={EXPLODED_VIEWBOX}>
        <defs>
          <linearGradient id="hfx-scan" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={CANARY} stopOpacity="0" />
            <stop offset="0.5" stopColor={CANARY} stopOpacity="0.7" />
            <stop offset="1" stopColor={CANARY} stopOpacity="0" />
          </linearGradient>
        </defs>
        <BlueprintFrame />
        <g className="hfx-float">
          <ExplodedParts partClassName="hfx-part" />
        </g>
        <rect className="hfx-scan" x={-0.4} y={-22} width={0.8} height={150} fill="url(#hfx-scan)" />
      </svg>
    </div>
  );
}
