import type { CSSProperties, ReactNode } from 'react';
import {
  ARC_INNER,
  ARC_TOP,
  BODY,
  CANARY,
  FAIRING,
  FORK,
  FRONT_WHEEL,
  REAR_WHEEL,
  ROAD,
  SWINGARM,
  TANK,
  WHEEL_RADIUS,
  WINGS,
} from './mark-geometry';

/*
 * The "exploded parts diagram" of the bike: the mark's parts drawn as blueprint
 * outlines, each moved apart by --dx/--dy, with numbered callouts. Shared by
 * the home-hero backdrop (parts drift apart and back in a loop) and the opening
 * animation (parts draw on, then assemble into the logo). Base looks are the
 * .bp-* classes in globals.css; each user animates the parts with its own class.
 * The mobile app draws the same diagram in lib/core/widgets/brand_intro.dart.
 */

/** View box that fits the diagram with its callouts and frame. */
export const EXPLODED_VIEWBOX = '-34 -22 208 150';

type Vars = CSSProperties & Record<`--${string}`, string>;

function Part({ i, dx, dy, className, children }: { i: number; dx: number; dy: number; className: string; children: ReactNode }) {
  const style: Vars = { '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': String(i) };
  return (
    <g className={`bp-part ${className}`} style={style}>
      {children}
    </g>
  );
}

/** A dotted leader from the part to a numbered bubble. */
function Callout({ n, from, to }: { n: number; from: [number, number]; to: [number, number] }) {
  const style: Vars = { '--c': String(n - 1) };
  return (
    <g className="bp-callout" style={style}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
      <circle cx={from[0]} cy={from[1]} r={0.9} className="bp-callout-dot" />
      <circle cx={to[0]} cy={to[1]} r={4.4} />
      <text x={to[0]} y={to[1] + 0.2}>
        {n}
      </text>
    </g>
  );
}

function Wheel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <>
      <circle className="bp-tyre" cx={cx} cy={cy} r={WHEEL_RADIUS} />
      <circle className="bp-line" cx={cx} cy={cy} r={WHEEL_RADIUS - 5} pathLength={1} />
      <circle className="bp-accent" cx={cx} cy={cy} r={4.5} pathLength={1} />
    </>
  );
}

/** Blueprint corner ticks and the plate caption. */
export function BlueprintFrame({ className = '' }: { className?: string }) {
  return (
    <g className={`bp-frame ${className}`}>
      <path d="M-30 -12V-18H-24M164 -18H170V-12M170 116V122H164M-24 122H-30V116" />
      <text x={-29} y={130}>
        FIG. 1 · EXPLODED VIEW
      </text>
      <text x={170} y={130} textAnchor="end">
        OEM FIT ✓
      </text>
    </g>
  );
}

/** The parts, moved apart; [partClassName] animates them (see globals.css). */
export function ExplodedParts({ partClassName }: { partClassName: string }) {
  return (
    <>
      <Part i={0} dx={0} dy={12} className={partClassName}>
        <path className="bp-accent" d={ROAD} pathLength={1} />
      </Part>
      <Part i={1} dx={0} dy={-14} className={partClassName}>
        <path className="bp-line" d={ARC_TOP} pathLength={1} />
        <path className="bp-accent" d={ARC_INNER} pathLength={1} />
        <Callout n={2} from={[100, 18]} to={[112, -6]} />
      </Part>
      <Part i={2} dx={-20} dy={-8} className={partClassName}>
        {WINGS.map((w) => (
          <path key={w.d} className={w.fill === CANARY ? 'bp-accent bp-fill-accent' : 'bp-line bp-fill'} d={w.d} pathLength={1} />
        ))}
        <Callout n={1} from={[16, 20]} to={[0, 4]} />
      </Part>
      <Part i={3} dx={-18} dy={9} className={partClassName}>
        <Wheel {...REAR_WHEEL} />
        <Callout n={4} from={[26, 94]} to={[10, 110]} />
      </Part>
      <Part i={4} dx={20} dy={9} className={partClassName}>
        <Wheel {...FRONT_WHEEL} />
        <Callout n={5} from={[121, 92]} to={[140, 108]} />
      </Part>
      <Part i={5} dx={-9} dy={6} className={partClassName}>
        <path className="bp-line" d={SWINGARM} pathLength={1} />
        <Callout n={6} from={[54, 76]} to={[56, 96]} />
      </Part>
      <Part i={6} dx={13} dy={-3} className={partClassName}>
        <path className="bp-line" d={FORK} pathLength={1} />
      </Part>
      <Part i={7} dx={3} dy={-7} className={partClassName}>
        <path className="bp-line bp-fill" d={BODY} pathLength={1} />
        <path className="bp-accent bp-fill-accent" d={FAIRING} pathLength={1} />
        <path className="bp-accent bp-fill-accent" d={TANK} pathLength={1} />
        <circle className="bp-accent" cx={72} cy={66} r={4.5} pathLength={1} />
        <Callout n={3} from={[122, 56]} to={[142, 44]} />
      </Part>
    </>
  );
}
