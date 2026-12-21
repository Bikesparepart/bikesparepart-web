import { TAGLINE } from '@/lib/constants';
import { BlueprintFrame, ExplodedParts } from './exploded-diagram';
import {
  ARC_INNER,
  ARC_TOP,
  BODY,
  CANARY,
  FAIRING,
  FORK,
  FRONT_WHEEL,
  INK,
  REAR_WHEEL,
  ROAD,
  SWINGARM,
  TANK,
  WHEEL_RADIUS,
  WHITE,
  WINGS,
} from './mark-geometry';

/*
 * Opening animation, as in the mobile app (styles: .brand-intro in globals.css):
 * the bike appears as a blueprint, an exploded parts diagram whose outlines draw
 * on and whose numbered callouts pop in. The parts then slide together while the
 * diagram zooms down to logo size, the outline turns into the solid mark with a
 * pulse and a light sweep, and the wordmark rises in before the overlay fades.
 * Pure CSS on server-rendered SVG, so it starts with the first paint while the
 * page loads underneath.
 *
 * Shown once per browser session; a click or Esc skips it, and it never shows
 * when the system asks for reduced motion. Both skips are flags on <html>
 * (which already suppresses hydration warnings), so React never sees a change.
 */

const SKIP_SCRIPT = `(function(){var d=document.documentElement;try{if(sessionStorage.getItem('bsp-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches){d.setAttribute('data-intro-skip','');return}sessionStorage.setItem('bsp-intro','1')}catch(e){}function s(){d.setAttribute('data-intro-skip','')}document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.brand-intro'))s()});document.addEventListener('keydown',function(e){if(e.key==='Escape')s()});setTimeout(s,6500)})();`;

function Bar({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={9.2} strokeLinecap="round" />
      <path d={d} fill="none" stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
    </>
  );
}

/** The finished mark, exactly as public/logos/bikesparepart_mark_dark.svg. */
function SolidMark() {
  return (
    <>
      <g fill="none" strokeLinecap="round">
        <path d={ARC_TOP} stroke={WHITE} strokeWidth={6} />
        <path d={ARC_INNER} stroke={CANARY} strokeWidth={4} />
        <path d={ROAD} stroke={CANARY} strokeWidth={5} />
      </g>
      {WINGS.map((w) => (
        <g key={w.d}>
          <path d={w.d} fill="none" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
          <path d={w.d} fill={w.fill} />
        </g>
      ))}
      {[REAR_WHEEL, FRONT_WHEEL].map((c) => (
        <g key={c.cx}>
          <circle cx={c.cx} cy={c.cy} r={WHEEL_RADIUS} fill="none" stroke={WHITE} strokeWidth={7} />
          <circle cx={c.cx} cy={c.cy} r={4.5} fill={CANARY} />
        </g>
      ))}
      <Bar d={SWINGARM} />
      <Bar d={FORK} />
      <path d={BODY} fill="none" stroke={INK} strokeWidth={3.2} strokeLinejoin="round" />
      <path d={BODY} fill={WHITE} />
      <path d={FAIRING} fill={CANARY} />
      <path d={TANK} fill={CANARY} />
      <path d="M112 54L119 58" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M88 36L98 31" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
      <circle cx={72} cy={66} r={4.5} fill={CANARY} />
    </>
  );
}

/** The finished mark's bright areas, used as the mask for the light sweep. */
function ShineMask() {
  return (
    <mask id="bi-shine-mask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="180" height="156">
      <g fill="none" strokeLinecap="round">
        <path d={ARC_TOP} stroke={WHITE} strokeWidth={6} />
        <path d={ARC_INNER} stroke={WHITE} strokeWidth={4} />
        <path d={ROAD} stroke={WHITE} strokeWidth={5} />
        <circle cx={REAR_WHEEL.cx} cy={REAR_WHEEL.cy} r={WHEEL_RADIUS} stroke={WHITE} strokeWidth={7} />
        <circle cx={FRONT_WHEEL.cx} cy={FRONT_WHEEL.cy} r={WHEEL_RADIUS} stroke={WHITE} strokeWidth={7} />
        <path d={SWINGARM} stroke={WHITE} strokeWidth={6} />
        <path d={FORK} stroke={WHITE} strokeWidth={6} />
      </g>
      {WINGS.map((w) => (
        <path key={w.d} d={w.d} fill={WHITE} />
      ))}
      <path d={BODY} fill={WHITE} />
    </mask>
  );
}

export function BrandIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="brand-intro" aria-hidden="true">
        <div className="bi-lockup">
          <div className="bi-glow" />
          <svg className="bi-mark" viewBox="0 0 140 116" overflow="visible">
            <defs>
              <linearGradient id="bi-shine-band" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor={WHITE} stopOpacity="0" />
                <stop offset="0.5" stopColor={WHITE} stopOpacity="0.65" />
                <stop offset="1" stopColor={WHITE} stopOpacity="0" />
              </linearGradient>
              <ShineMask />
            </defs>
            <g className="bi-zoom">
              <g className="bi-blueprint">
                <BlueprintFrame className="bi-frame" />
                <ExplodedParts partClassName="bi-part" />
              </g>
              <g className="bi-pulse">
                <g className="bi-solid">
                  <SolidMark />
                </g>
                <g mask="url(#bi-shine-mask)">
                  <g transform="rotate(22 70 58)">
                    <rect className="bi-shine" x={-22} y={-100} width={44} height={320} fill="url(#bi-shine-band)" />
                  </g>
                </g>
              </g>
            </g>
          </svg>
          <p className="bi-wordmark font-display">
            <span className="text-white">bike</span>
            <span className="text-canary">sparepart</span>
          </p>
          <p className="bi-tagline">{TAGLINE}</p>
        </div>
      </div>
    </>
  );
}
