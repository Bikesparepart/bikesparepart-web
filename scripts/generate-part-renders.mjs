#!/usr/bin/env node
/**
 * Generates the studio-style part renders: public/parts/*.svg for the website
 * and ../mobile/assets/parts/*.webp for the Flutter app (flutter_svg cannot draw
 * the blur and texture effects, so the app gets rasterised copies).
 *
 * Original artwork only: generic parts, no manufacturer imagery or trade dress.
 * Every render shares one light source (top left), one set of materials and a
 * soft floor shadow, so a grid of cards reads as a single product shoot. These
 * stand in until real product photos are uploaded (a part's imageUrl wins).
 *
 *   node scripts/generate-part-renders.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'parts');
const MOBILE_OUT = join(ROOT, '..', 'mobile', 'assets', 'parts');
/** Big enough for the app's part detail hero at 3x; WebP keeps each file small. */
const MOBILE_PX = 720;

/* ───────────── geometry ───────────── */

const f = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => `${f(x)} ${f(y)}`;
const rad = (deg) => (deg * Math.PI) / 180;
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const range = (n) => Array.from({ length: n }, (_, i) => i);

const circle = (cx, cy, r) => `M${pt(cx - r, cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
const ellipse = (cx, cy, rx, ry) => `M${pt(cx - rx, cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
const rrect = (x, y, w, h, r) =>
  `M${pt(x + r, y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${pt(x + w, y + r)}V${f(y + h - r)}A${r} ${r} 0 0 1 ${pt(x + w - r, y + h)}H${f(x + r)}A${r} ${r} 0 0 1 ${pt(x, y + h - r)}V${f(y + r)}A${r} ${r} 0 0 1 ${pt(x + r, y)}Z`;
const poly = (points) => `M${points.map(([x, y]) => pt(x, y)).join('L')}Z`;

/** Annular sector, angles in degrees clockwise from +x. */
function sector(cx, cy, r1, r2, a1, a2) {
  const large = a2 - a1 > 180 ? 1 : 0;
  const [x1, y1] = polar(cx, cy, r2, rad(a1));
  const [x2, y2] = polar(cx, cy, r2, rad(a2));
  const [x3, y3] = polar(cx, cy, r1, rad(a2));
  const [x4, y4] = polar(cx, cy, r1, rad(a1));
  return `M${pt(x1, y1)}A${r2} ${r2} 0 ${large} 1 ${pt(x2, y2)}L${pt(x3, y3)}A${r1} ${r1} 0 ${large} 0 ${pt(x4, y4)}Z`;
}

/** Toothed outline. rTip < rRoot gives internal splines. */
function gear(cx, cy, rRoot, rTip, n, tip = 0.32, base = 0.56) {
  const step = (2 * Math.PI) / n;
  let d = '';
  for (const i of range(n)) {
    const a = -Math.PI / 2 + i * step;
    const p1 = polar(cx, cy, rRoot, a - (step * base) / 2);
    const p2 = polar(cx, cy, rTip, a - (step * tip) / 2);
    const p3 = polar(cx, cy, rTip, a + (step * tip) / 2);
    const p4 = polar(cx, cy, rRoot, a + (step * base) / 2);
    const next = polar(cx, cy, rRoot, a + step - (step * base) / 2);
    const sweepTip = rTip > rRoot ? 1 : 0;
    d += `${i === 0 ? 'M' : 'L'}${pt(...p1)}L${pt(...p2)}A${f(rTip)} ${f(rTip)} 0 0 ${sweepTip} ${pt(...p3)}L${pt(...p4)}A${f(rRoot)} ${f(rRoot)} 0 0 1 ${pt(...next)}`;
  }
  return `${d}Z`;
}

const hexagon = (cx, cy, r, rot = 0) => poly(range(6).map((i) => polar(cx, cy, r, rad(rot + i * 60))));

/* ───────────── materials ───────────── */

const stops = (list) => list.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op === undefined ? '' : ` stop-opacity="${op}"`}/>`).join('');
const lin = (id, [x1, y1, x2, y2], list) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, [cx, cy, r], list) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
const H = [0, 0, 1, 0];
const V = [0, 0, 0, 1];
const D = [0, 0, 1, 1];
/** Cylinder shading: core shadow, highlight band, reflected light at the far edge. */
const cyl = (c) => [[0, c[0]], [0.16, c[1]], [0.3, c[2]], [0.46, c[1]], [0.8, c[3]], [1, c[4]]];
const STEEL = ['#6b737b', '#bcc3c9', '#f7f9fa', '#525a61', '#8d959c'];
const DARK = ['#0c0f11', '#343b41', '#6d767e', '#0f1214', '#2a3035'];
const ACCENT = ['#8a6d00', '#f2c400', '#fff3a6', '#7a5f00', '#c9a200'];
const ALU = ['#8e959b', '#d1d5d8', '#fcfcfc', '#7c8389', '#aab0b5'];
const BRASS = ['#6e5216', '#d8b15a', '#fff1c4', '#694c11', '#a87d2a'];
const CHROME = [[0, '#4a5157'], [0.1, '#e0e5e9'], [0.2, '#ffffff'], [0.3, '#9ba3aa'], [0.46, '#2c3237'], [0.58, '#b9c1c7'], [0.74, '#f7f9fa'], [0.9, '#6b747b'], [1, '#a8b0b6']];

const MATERIALS = {
  steel: lin('steel', D, [[0, '#fbfcfd'], [0.32, '#d3d9de'], [0.56, '#9aa3ab'], [0.74, '#e3e7ea'], [1, '#7c858d']]),
  steelEdge: lin('steelEdge', V, [[0, '#a2aab1'], [1, '#3d444a']]),
  steelH: lin('steelH', H, cyl(STEEL)),
  steelV: lin('steelV', V, cyl(STEEL)),
  alu: lin('alu', D, [[0, '#f6f7f8'], [0.45, '#d0d4d8'], [0.75, '#aab1b7'], [1, '#dde1e4']]),
  aluH: lin('aluH', H, cyl(ALU)),
  aluV: lin('aluV', V, cyl(ALU)),
  chromeH: lin('chromeH', H, CHROME),
  chromeV: lin('chromeV', V, CHROME),
  dark: lin('dark', V, [[0, '#4d555d'], [0.45, '#252b30'], [1, '#101316']]),
  darkD: lin('darkD', D, [[0, '#59626a'], [0.4, '#2a3036'], [1, '#0e1113']]),
  darkH: lin('darkH', H, cyl(DARK)),
  darkV: lin('darkV', V, cyl(DARK)),
  darkEdge: lin('darkEdge', V, [[0, '#262b30'], [1, '#060708']]),
  accent: lin('accent', D, [[0, '#fff0a0'], [0.4, '#ffd60a'], [1, '#a88600']]),
  accentH: lin('accentH', H, cyl(ACCENT)),
  accentV: lin('accentV', V, cyl(ACCENT)),
  accentEdge: lin('accentEdge', V, [[0, '#a88600'], [1, '#5c4800']]),
  brass: lin('brass', D, [[0, '#fff0c0'], [0.4, '#d8b05a'], [1, '#7d5c1c']]),
  brassH: lin('brassH', H, cyl(BRASS)),
  brassEdge: lin('brassEdge', V, [[0, '#9b7426'], [1, '#4f3a0c']]),
  ceramicH: lin('ceramicH', H, [[0, '#b2b9c2'], [0.22, '#f3f5f8'], [0.36, '#ffffff'], [0.7, '#dde2e8'], [1, '#9fa7b1']]),
  friction: lin('friction', D, [[0, '#6b645d'], [1, '#2c2926']]),
  bronze: lin('bronze', D, [[0, '#c79f74'], [0.5, '#93694a'], [1, '#5c3f28']]),
  cast: lin('cast', D, [[0, '#f0eee9'], [0.45, '#c4c1ba'], [0.8, '#99968f'], [1, '#bcb9b2']]),
  castH: lin('castH', H, cyl(['#8a8780', '#cfccc5', '#f6f4f0', '#7d7a73', '#a5a29b'])),
  castEdge: lin('castEdge', V, [[0, '#8f8c85'], [1, '#4f4c47']]),
  rotorFace: radial('rotorFace', [0.5, 0.5, 0.5], [[0, '#9aa2a9'], [0.66, '#a9b1b8'], [0.74, '#eef1f3'], [0.83, '#c1c7cc'], [0.91, '#f4f6f8'], [1, '#8a939a']]),
  faceRadial: radial('faceRadial', [0.5, 0.5, 0.5], [[0, '#f0f2f4'], [0.5, '#c3c9ce'], [0.8, '#e4e8eb'], [1, '#8b949b']]),
  sheen: radial('sheen', [0.28, 0.2, 0.85], [[0, '#ffffff', 0.6], [0.55, '#ffffff', 0.08], [1, '#ffffff', 0]]),
  shade: lin('shade', V, [[0, '#000000', 0], [0.6, '#000000', 0.04], [1, '#000000', 0.3]]),
  glass: lin('glass', H, [[0, '#9fb2c1', 0.55], [0.18, '#ffffff', 0.9], [0.3, '#e3ecf2', 0.35], [0.75, '#c7d4de', 0.3], [1, '#8ea2b2', 0.6]]),
  lens: radial('lens', [0.4, 0.36, 0.66], [[0, '#6b7d8b'], [0.5, '#1d252c'], [1, '#080b0d']]),
  reflector: radial('reflector', [0.5, 0.5, 0.5], [[0, '#ffffff'], [0.3, '#cdd4da'], [0.55, '#7a848c'], [0.8, '#eceff2'], [1, '#88919a']]),
  glow: radial('glow', [0.5, 0.5, 0.5], [[0, '#fffbf2', 1], [0.55, '#fff0d4', 0.55], [1, '#fff0d4', 0]]),
  oil: lin('oil', V, [[0, '#f6b443'], [1, '#9c5a08']]),
  paper: lin('paper', H, [[0, '#fbf8f0'], [1, '#e4dccb']]),
  paperDark: lin('paperDark', H, [[0, '#cfc5ae'], [1, '#a99f88']]),
  copper: lin('copper', V, [[0, '#f5c39a'], [0.5, '#c8774a'], [1, '#7a3f1e']]),
  grain: `<pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".8" fill="#000" opacity=".22"/><circle cx="5" cy="4.5" r=".7" fill="#fff" opacity=".14"/><circle cx="3.5" cy="6" r=".5" fill="#000" opacity=".16"/></pattern>`,
  ribs: `<pattern id="ribs" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="3" height="8" fill="#ffffff" opacity=".09"/><rect x="3" width="1.4" height="8" fill="#000" opacity=".35"/></pattern>`,
  soft: `<filter id="soft" x="-40%" y="-300%" width="180%" height="700%"><feGaussianBlur stdDeviation="9"/></filter>`,
  softSm: `<filter id="softSm" x="-40%" y="-300%" width="180%" height="700%"><feGaussianBlur stdDeviation="3"/></filter>`,
  blur: `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>`,
  bloom: `<filter id="bloom" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>`,
};

/* ───────────── building blocks ───────────── */

/** Soft contact shadow on the studio floor. */
const shadow = (cx, cy, rx, ry = 12) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0b0f12" opacity=".2" filter="url(#soft)"/>` +
  `<ellipse cx="${cx}" cy="${cy - 2}" rx="${f(rx * 0.62)}" ry="${f(ry * 0.45)}" fill="#0b0f12" opacity=".26" filter="url(#softSm)"/>`;

let uid = 0;
/**
 * A flat part with real thickness: the outline is stacked toward the bottom
 * right in the edge colour, then the lit face, sheen and a fine bevel line.
 */
function solid(d, { depth = [6, 9], steps = 8, edge = 'url(#steelEdge)', face = 'url(#steel)', sheen = true, bevel = 0.45, extra = '' } = {}) {
  const id = `s${++uid}`;
  let out = `<defs><path id="${id}" d="${d}" fill-rule="evenodd"/></defs>`;
  for (let i = steps; i >= 1; i--) out += `<use href="#${id}" x="${f((depth[0] * i) / steps)}" y="${f((depth[1] * i) / steps)}" fill="${edge}"/>`;
  out += `<use href="#${id}" fill="${face}"/>`;
  out += extra.replaceAll('$ID', id);
  if (sheen) out += `<use href="#${id}" fill="url(#sheen)"/>`;
  if (bevel) out += `<use href="#${id}" fill="none" stroke="#ffffff" stroke-opacity="${bevel}" stroke-width="1.2"/>`;
  return out;
}

/** Overlay a pattern (grain, ribs) clipped to the last solid's outline. */
const texture = (pattern, opacity = 1) => `<use href="#$ID" fill="url(#${pattern})" opacity="${opacity}"/>`;

/** Upright cylinder seen slightly from above. */
function cylinderV(cx, top, bottom, rx, ry, { side = 'url(#steelH)', cap = 'url(#faceRadial)', capStroke = true } = {}) {
  const d = `M${pt(cx - rx, top)}V${f(bottom)}A${rx} ${ry} 0 0 0 ${pt(cx + rx, bottom)}V${f(top)}Z`;
  return `<path d="${d}" fill="${side}"/><path d="${ellipse(cx, top, rx, ry)}" fill="${cap}"${capStroke ? ' stroke="#ffffff" stroke-opacity=".5" stroke-width="1"' : ''}/>`;
}

/** Horizontal tube with rounded ends (lying cylinder). */
const barH = (x, y, w, h, fill = 'url(#steelV)', r = h / 2) => `<path d="${rrect(x, y, w, h, Math.min(r, h / 2))}" fill="${fill}"/>`;
/** Vertical tube with rounded ends. */
const barV = (x, y, w, h, fill = 'url(#steelH)', r = w / 2) => `<path d="${rrect(x, y, w, h, Math.min(r, w / 2))}" fill="${fill}"/>`;

/** Rubber or plastic hose / sheath along a path, with a specular streak. */
const tube = (d, width, { color = '#15191c', mid = '#2c3338', hi = '#8a949c', hiOpacity = 0.55 } = {}) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${mid}" stroke-width="${f(width * 0.6)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-0.6 -1)"/>` +
  `<path d="${d}" fill="none" stroke="${hi}" stroke-opacity="${hiOpacity}" stroke-width="${f(Math.max(1.4, width * 0.18))}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1.4 -${f(width * 0.22)})"/>`;

/** Hex bolt head seen face-on, with a chamfer ring. */
const boltHead = (cx, cy, r, rot = 0) =>
  solid(hexagon(cx, cy, r, rot), { depth: [2, 3], steps: 3, face: 'url(#steel)' }) +
  `<circle cx="${cx}" cy="${cy}" r="${f(r * 0.72)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>`;

/** Coil spring lying horizontally. */
function coilH(x1, x2, y, r, turns, color = '#d6dbe0', back = '#6f787f', width = 2.8) {
  const p = (x2 - x1) / turns;
  let backs = '';
  let fronts = '';
  for (const i of range(turns)) {
    const x = x1 + i * p;
    backs += `<path d="M${pt(x, y + r)}Q${pt(x + p * 0.25, y)} ${pt(x + p * 0.5, y - r)}" fill="none" stroke="${back}" stroke-width="${width}" stroke-linecap="round"/>`;
    fronts += `<path d="M${pt(x + p * 0.5, y - r)}Q${pt(x + p * 0.75, y)} ${pt(x + p, y + r)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  }
  return backs + fronts;
}

const text = (x, y, size, content, { fill = '#ffffff', weight = 800, anchor = 'middle', spacing = 0, opacity = 1 } = {}) =>
  `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${spacing}" opacity="${opacity}">${content}</text>`;

/* ───────────── parts ───────────── */

const PARTS = {};

PARTS.sprocket = () => {
  const cx = 200;
  const cy = 186;
  const bolts = range(5).map((i) => circle(...polar(cx, cy, 50, rad(-90 + i * 72)), 7)).join('');
  const lightening = range(5).map((i) => circle(...polar(cx, cy, 90, rad(-54 + i * 72)), 20)).join('');
  return (
    shadow(206, 352, 142, 13) +
    solid(gear(cx, cy, 128, 147, 38, 0.3, 0.55) + circle(cx, cy, 30) + bolts + lightening, { depth: [7, 10], steps: 10 }) +
    `<circle cx="${cx}" cy="${cy}" r="120" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/>` +
    `<circle cx="${cx}" cy="${cy}" r="117.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>` +
    solid(circle(cx, cy, 66) + circle(cx, cy, 30) + bolts, { depth: [2, 3], steps: 3, face: 'url(#faceRadial)', sheen: false }) +
    `<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#2a3035" stroke-opacity=".5" stroke-width="2"/>`
  );
};

PARTS['disc-rotor'] = () => {
  const cx = 200;
  const cy = 186;
  let wave = '';
  for (const i of range(361)) {
    const a = rad(i);
    wave += `${i ? 'L' : 'M'}${pt(...polar(cx, cy, 150 + 5 * Math.sin(a * 14), a))}`;
  }
  wave += 'Z';
  const drilled = range(30)
    .flatMap((i) => [112, 125, 138].map((r, k) => circle(...polar(cx, cy, r, rad(i * 12 + k * 4)), 4.2)))
    .join('');
  const carrier =
    circle(cx, cy, 108) +
    circle(cx, cy, 28) +
    range(5).map((i) => circle(...polar(cx, cy, 45, rad(-90 + i * 72)), 6.5)).join('') +
    range(5).map((i) => circle(...polar(cx, cy, 76, rad(-54 + i * 72)), 17)).join('');
  const buttons = range(10)
    .map((i) => {
      const [x, y] = polar(cx, cy, 104, rad(-90 + i * 36));
      return `<circle cx="${f(x)}" cy="${f(y)}" r="7.5" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".5"/><circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="#3d444a"/>`;
    })
    .join('');
  return (
    shadow(206, 354, 146, 13) +
    solid(carrier, { depth: [5, 7], steps: 6, face: 'url(#accent)', edge: 'url(#accentEdge)' }) +
    solid(wave + circle(cx, cy, 100) + drilled, { depth: [6, 8], steps: 8, face: 'url(#rotorFace)' }) +
    buttons
  );
};

PARTS['clutch-plate'] = () => {
  const cx = 200;
  const cy = 186;
  const grooves = range(16)
    .map((i) => {
      const a = rad(i * 22.5 + 11);
      const [x1, y1] = polar(cx, cy, 86, a);
      const [x2, y2] = polar(cx, cy, 134, a);
      return `<path d="M${pt(x1, y1)}L${pt(x2, y2)}" stroke="#2b1d12" stroke-opacity=".75" stroke-width="4"/><path d="M${pt(x1 + 2, y1 + 2)}L${pt(x2 + 2, y2 + 2)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>`;
    })
    .join('');
  return (
    shadow(206, 352, 146, 13) +
    solid(gear(cx, cy, 138, 156, 8, 0.4, 0.48) + gear(cx, cy, 64, 57, 24, 0.4, 0.55), { depth: [4, 6], steps: 5 }) +
    solid(circle(cx, cy, 136) + circle(cx, cy, 84), { depth: [3, 4], steps: 4, face: 'url(#bronze)', edge: 'url(#brassEdge)', extra: texture('grain'), bevel: 0.3 }) +
    grooves
  );
};

PARTS['brake-shoe'] = () => {
  const cx = 200;
  const cy = 186;
  const shoe = (a1, a2) => {
    const mid = (a1 + a2) / 2;
    const holes = [mid - 28, mid + 28].map((a) => circle(...polar(cx, cy, 97, rad(a)), 7)).join('');
    return (
      solid(sector(cx, cy, 78, 116, a1 + 12, a2 - 12) + holes, { depth: [4, 6], steps: 5, face: 'url(#alu)' }) +
      solid(sector(cx, cy, 112, 123, a1, a2), { depth: [5, 7], steps: 6 }) +
      solid(sector(cx, cy, 123, 144, a1 + 6, a2 - 6), { depth: [5, 7], steps: 6, face: 'url(#friction)', edge: 'url(#darkEdge)', extra: texture('grain'), bevel: 0.25 })
    );
  };
  return (
    shadow(206, 344, 140, 13) +
    shoe(100, 260) +
    shoe(-80, 80) +
    coilH(170, 230, 104, 8, 7) +
    coilH(170, 230, 268, 8, 7) +
    [
      [168, 104],
      [232, 104],
      [168, 268],
      [232, 268],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#c9cfd4" stroke-width="2.6"/>`)
      .join('')
  );
};

PARTS['disc-pad'] = () => {
  const backing =
    'M-104 -30C-62 -54 62 -54 104 -30C116 -20 118 22 106 36C62 56 -62 56 -106 36C-118 22 -116 -20 -104 -30Z' + circle(-70, -46, 0.01);
  const ear = `${circle(-72, -54, 18)}${circle(-72, -54, 6.5)}`;
  const block = 'M-90 -24C-52 -42 52 -42 90 -24C99 -16 100 14 92 26C52 42 -52 42 -92 26C-100 14 -99 -16 -90 -24Z';
  const pad = (x, y, rot, dim) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">` +
    solid(ear, { depth: [3, 4], steps: 4 }) +
    solid(backing, { depth: [3, 5], steps: 5 }) +
    `<g transform="translate(0 -8)">` +
    solid(block, { depth: [0, 8], steps: 8, face: 'url(#friction)', edge: 'url(#darkEdge)', extra: texture('grain'), bevel: 0.2 }) +
    `<path d="M0 -36V36" stroke="#141110" stroke-width="5" stroke-linecap="round"/><path d="M2 -34V34" stroke="#fff" stroke-opacity=".15" stroke-width="1.2"/>` +
    `</g>` +
    (dim ? `<path d="${backing}" fill="#0b0f12" opacity=".14"/>` : '') +
    `</g>`;
  return shadow(206, 318, 150, 14) + pad(170, 160, -7, true) + pad(222, 250, 4, false);
};

PARTS.caliper = () => {
  // Arched two-piston body that hugs a disc, seen from the outboard side.
  const cx = 200;
  const cy = 372;
  const mountBolt = (a) => boltHead(...polar(cx, cy, 152, rad(a)), 13, 30);
  const pocket = sector(cx, cy, 134, 172, 240, 300);
  const [bx, by] = polar(cx, cy, 190, rad(300));
  const [hx, hy] = polar(cx, cy, 192, rad(238));
  return (
    shadow(206, 316, 170, 14) +
    tube(`M${pt(hx, hy)}C${pt(hx - 14, hy - 40)} ${pt(hx - 44, hy - 62)} ${pt(hx - 78, hy - 74)}`, 13) +
    solid(sector(cx, cy, 116, 190, 216, 324), { depth: [9, 13], steps: 12, face: 'url(#accent)', edge: 'url(#accentEdge)' }) +
    // machined pocket on the outboard face
    `<path d="${pocket}" fill="#7a5f00" opacity=".28"/>` +
    `<path d="${pocket}" fill="none" stroke="#5c4800" stroke-opacity=".5" stroke-width="2.5" transform="translate(-1 -1.5)"/>` +
    `<path d="${pocket}" fill="none" stroke="#fff3b8" stroke-opacity=".65" stroke-width="1.4" transform="translate(1.2 1.8)"/>` +
    `<path d="${sector(cx, cy, 120, 124, 222, 318)}" fill="#5c4800" opacity=".35"/>` +
    mountBolt(225) +
    mountBolt(315) +
    `<path d="${sector(cx, cy, 182, 186, 226, 314)}" fill="#fff" opacity=".45" filter="url(#blur)"/>` +
    // banjo fitting and bleed nipple
    `<ellipse cx="${f(hx)}" cy="${f(hy)}" rx="17" ry="12" fill="url(#chromeV)" stroke="#3d444a" stroke-opacity=".4"/><circle cx="${f(hx)}" cy="${f(hy)}" r="6" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".5"/>` +
    boltHead(bx, by, 10, 0) +
    barV(bx - 4, by - 26, 8, 24, 'url(#chromeH)')
  );
};

PARTS['master-cylinder'] = () =>
  shadow(212, 344, 150, 13) +
  tube('M230 286C226 318 196 340 150 352', 12) +
  // handlebar clamp
  solid(circle(112, 236, 42) + circle(112, 236, 20), { depth: [5, 7], steps: 6, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.3 }) +
  `<path d="M70 236H154" stroke="#05070a" stroke-opacity=".7" stroke-width="2"/>` +
  boltHead(112, 202, 8) +
  boltHead(112, 270, 8) +
  // body
  barH(138, 212, 172, 52, 'url(#darkV)', 10) +
  `<rect x="150" y="212" width="6" height="52" fill="#000" opacity=".25"/>` +
  // reservoir and cap
  solid(rrect(170, 112, 124, 102, 12), { depth: [6, 8], steps: 6, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.25 }) +
  `<circle cx="232" cy="172" r="17" fill="url(#chromeV)"/><circle cx="232" cy="172" r="13" fill="#1a1f23"/><path d="M219 174A13 13 0 0 0 245 174Z" fill="url(#oil)"/><path d="M223 164A11 11 0 0 1 238 161" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>` +
  solid(rrect(162, 96, 140, 24, 7), { depth: [3, 5], steps: 4, face: 'url(#accent)', edge: 'url(#accentEdge)' }) +
  [180, 284].map((x) => `<circle cx="${x}" cy="108" r="6" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".5"/><path d="M${x - 3} 108H${x + 3}" stroke="#3d444a" stroke-width="1.6"/>`).join('') +
  // lever pivot and stub
  solid('M300 224C330 228 352 252 362 296L346 302C334 268 318 252 296 250Z', { depth: [4, 6], steps: 5, face: 'url(#alu)' }) +
  `<circle cx="306" cy="238" r="20" fill="url(#alu)" stroke="#6b737b" stroke-opacity=".4"/><circle cx="306" cy="238" r="8" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".6"/>` +
  `<ellipse cx="230" cy="276" rx="18" ry="10" fill="url(#chromeH)"/>`;

PARTS.lever = () => {
  const blade = 'M120 116C196 124 276 168 336 226A17 17 0 0 1 318 256C260 206 186 172 112 162Z';
  const slot = 'M168 146C214 154 256 176 292 206';
  return (
    shadow(222, 284, 150, 12) +
    solid(blade + circle(104, 140, 0.01), { depth: [6, 9], steps: 8, face: 'url(#alu)' }) +
    `<path d="${slot}" fill="none" stroke="#7c848b" stroke-width="10" stroke-linecap="round"/><path d="${slot}" fill="none" stroke="#a9b0b6" stroke-width="6" stroke-linecap="round" transform="translate(1 2)"/>` +
    solid(circle(104, 140, 34) + circle(104, 140, 10), { depth: [6, 9], steps: 8, face: 'url(#alu)' }) +
    `<circle cx="104" cy="140" r="10" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".6"/><path d="M98 140H110M104 134V146" stroke="#3d444a" stroke-width="1.6"/>` +
    // adjuster dial
    solid(gear(150, 92, 18, 21, 16, 0.45, 0.6) + circle(150, 92, 0.01), { depth: [3, 6], steps: 6, face: 'url(#accent)', edge: 'url(#accentEdge)' }) +
    `<circle cx="150" cy="92" r="7" fill="#5c4800" opacity=".55"/>` +
    text(150, 96, 9, '3', { fill: '#fff' })
  );
};

PARTS.cable = () => {
  const loop = 'M96 296C52 226 110 128 210 122C306 116 344 206 290 252C240 294 160 268 168 214C174 172 236 160 262 196C280 222 300 262 318 300';
  return (
    shadow(206, 340, 150, 12) +
    tube(loop, 15) +
    // ferrule + adjuster on the left end, inner wire and barrel nipple
    `<g transform="translate(96 296) rotate(122)">${barH(-4, -9, 30, 18, 'url(#chromeV)', 3)}${barH(26, -6, 26, 12, 'url(#steelV)', 2)}${range(6)
      .map((i) => `<path d="M${30 + i * 4} -6V6" stroke="#4d555c" stroke-width="1"/>`)
      .join('')}${barH(30, -8, 8, 16, 'url(#accentV)', 2)}<path d="M52 0H86" stroke="#c9cfd4" stroke-width="3"/><path d="M52 -1H86" stroke="#fff" stroke-width="1"/>${barH(84, -7, 16, 14, 'url(#brassH)', 4)}</g>` +
    // ferrule on the right end and pear nipple
    `<g transform="translate(318 300) rotate(64)">${barH(-4, -9, 28, 18, 'url(#chromeV)', 3)}<path d="M24 0H50" stroke="#c9cfd4" stroke-width="3"/><path d="M24 -1H50" stroke="#fff" stroke-width="1"/><circle cx="56" cy="0" r="8" fill="url(#brass)"/></g>`
  );
};

PARTS.grip = () => {
  const grip = (x, y, s, dim) =>
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="${rrect(-120, -28, 226, 56, 10)}" fill="url(#darkV)"/>` +
    `<path d="${rrect(-112, -28, 210, 56, 6)}" fill="url(#ribs)"/>` +
    `<path d="${rrect(-120, -28, 226, 56, 10)}" fill="url(#shade)"/>` +
    `<rect x="-30" y="-28" width="40" height="56" fill="url(#grain)" opacity=".9"/>` +
    `<path d="${rrect(100, -38, 18, 76, 6)}" fill="url(#darkV)"/>` +
    `<path d="${rrect(116, -34, 22, 68, 5)}" fill="url(#accentV)"/>` +
    `<ellipse cx="138" cy="0" rx="7" ry="33" fill="#0b0d0f"/><ellipse cx="138" cy="0" rx="4" ry="16" fill="#000"/>` +
    `<ellipse cx="-120" cy="0" rx="8" ry="27" fill="url(#darkD)"/>` +
    (dim ? `<path d="${rrect(-128, -38, 274, 76, 10)}" fill="#0b0f12" opacity=".12"/>` : '') +
    `</g>`;
  return shadow(206, 300, 160, 13) + grip(214, 150, 0.92, true) + grip(186, 250, 1, false);
};

PARTS.chain = () => {
  const R = 230;
  const cx = 200;
  const cy = 424;
  const pitch = 42;
  const step = pitch / R;
  const start = rad(-90) - step * 4.5;
  const pins = range(10).map((i) => polar(cx, cy, R, start + i * step));
  const plate = (L, r, waist) => `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}C${f(L * 0.35)} ${waist} ${f(L * 0.65)} ${waist} ${L} ${r}A${r} ${r} 0 0 0 ${L} ${-r}C${f(L * 0.65)} ${-waist} ${f(L * 0.35)} ${-waist} 0 ${-r}Z`;
  const link = (i, outer) => {
    const [x1, y1] = pins[i];
    const [x2, y2] = pins[i + 1];
    const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return `<g transform="translate(${f(x1)} ${f(y1)}) rotate(${f(angle)})">${
      outer
        ? solid(plate(pitch, 18, 12.5), { depth: [0, 6], steps: 6, face: 'url(#brass)', edge: 'url(#brassEdge)' })
        : solid(plate(pitch, 15.5, 11), { depth: [0, 4], steps: 4, face: 'url(#steel)' })
    }</g>`;
  };
  let out = shadow(206, 300, 176, 14);
  for (const i of range(9)) if (i % 2 === 1) out += link(i, false);
  for (const [x, y] of pins) out += `<circle cx="${f(x)}" cy="${f(y)}" r="11.5" fill="url(#steelV)" stroke="#2c3238" stroke-opacity=".5"/>`;
  for (const i of range(9)) if (i % 2 === 0) out += link(i, true);
  for (const [x, y] of pins) out += `<circle cx="${f(x)}" cy="${f(y)}" r="6.5" fill="url(#steel)" stroke="#5b4210" stroke-opacity=".5"/><circle cx="${f(x - 1.5)}" cy="${f(y - 1.5)}" r="1.6" fill="#fff" opacity=".8"/>`;
  return out;
};

PARTS.belt = () => {
  const cx = 200;
  const cy = 176;
  const ring = ellipse(cx, cy, 152, 80) + ellipse(cx, cy, 120, 54);
  const cogs = range(36)
    .map((i) => {
      const a = rad(i * 10);
      const [x, y] = polar(cx, cy, 1, a);
      const ix = cx + 120 * Math.cos(a);
      const iy = cy + 54 * Math.sin(a);
      if (y >= cy - 2) return '';
      return `<path d="M${pt(ix, iy + 2)}V${f(iy + 20)}" stroke="#000" stroke-opacity=".55" stroke-width="3.5"/><path d="M${pt(ix + 2.4, iy + 2)}V${f(iy + 20)}" stroke="#fff" stroke-opacity=".1" stroke-width="1.2"/>` + (x ? '' : '');
    })
    .join('');
  return (
    shadow(206, 290, 168, 16) +
    solid(ring, { depth: [0, 24], steps: 16, face: 'url(#darkD)', edge: 'url(#dark)', bevel: 0.2, extra: texture('grain', 0.8) }) +
    cogs +
    `<path d="${ellipse(cx, cy, 136, 67)}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="10"/>` +
    text(cx, cy + 74, 12, 'CVT · KEVLAR CORD', { fill: '#ffffff', opacity: 0.55, spacing: 2, weight: 700 })
  );
};

PARTS.crankshaft = () => {
  const disc = (x) =>
    `<path d="M${x} 74H${x + 28}A38 120 0 0 1 ${x + 28} 314H${x}Z" fill="url(#steelV)"/>` +
    `<ellipse cx="${x}" cy="194" rx="38" ry="120" fill="url(#faceRadial)" stroke="#fff" stroke-opacity=".6"/>` +
    `<ellipse cx="${x}" cy="194" rx="38" ry="120" fill="url(#sheen)"/>` +
    `<ellipse cx="${x}" cy="194" rx="16" ry="50" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2"/>`;
  return (
    shadow(206, 326, 176, 14) +
    // right side shaft with timing gear and thread
    barH(286, 180, 92, 28, 'url(#steelV)', 4) +
    range(8).map((i) => `<path d="M${352 + i * 3} 181V207" stroke="#3d444a" stroke-opacity=".5" stroke-width="1"/>`).join('') +
    `<rect x="300" y="168" width="18" height="52" rx="3" fill="url(#steelV)"/>` +
    range(9).map((i) => `<path d="M300 ${170 + i * 6}H318" stroke="#3d444a" stroke-opacity=".45" stroke-width="1.4"/>`).join('') +
    disc(250) +
    // crank pin and connecting rod
    barH(176, 120, 76, 26, 'url(#chromeV)', 4) +
    `<path d="M196 118L204 42H222L230 118Z" fill="url(#steelH)"/>` +
    `<path d="M206 112L210 52H216L220 112Z" fill="#000" opacity=".18"/>` +
    solid(circle(213, 40, 24) + circle(213, 40, 11), { depth: [2, 3], steps: 3, face: 'url(#steel)' }) +
    `<circle cx="213" cy="40" r="11" fill="none" stroke="url(#brass)" stroke-width="4"/>` +
    solid(rrect(186, 112, 54, 42, 16), { depth: [2, 3], steps: 3, face: 'url(#steel)' }) +
    disc(150) +
    // left shaft
    barH(36, 178, 120, 32, 'url(#steelV)', 4) +
    `<rect x="70" y="186" width="22" height="7" rx="2" fill="#2a3035" opacity=".7"/>` +
    range(10).map((i) => `<path d="M${40 + i * 3} 179V209" stroke="#3d444a" stroke-opacity=".45" stroke-width="1"/>`).join('')
  );
};

PARTS.piston = () => {
  const cx = 200;
  const groove = (y, h = 5) =>
    `<path d="M125 ${y}Q${cx} ${y + 22} 275 ${y}" fill="none" stroke="#2a2f34" stroke-width="${h}"/>` +
    `<path d="M125 ${y - 3}Q${cx} ${y + 19} 275 ${y - 3}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`;
  return (
    shadow(206, 330, 120, 12) +
    `<path d="M125 96V292Q${cx} 324 275 292V96Z" fill="url(#aluH)"/>` +
    groove(124) +
    groove(140) +
    groove(156, 4) +
    // pin boss recess and wrist pin
    `<path d="${rrect(150, 186, 100, 82, 26)}" fill="#000" opacity=".12"/>` +
    `<path d="${rrect(150, 186, 100, 82, 26)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" transform="translate(1 2)"/>` +
    `<circle cx="${cx}" cy="226" r="27" fill="url(#aluH)" stroke="#000" stroke-opacity=".15"/>` +
    `<circle cx="${cx}" cy="226" r="19" fill="url(#chromeV)"/>` +
    `<circle cx="${cx}" cy="226" r="9" fill="#2a3035"/>` +
    `<circle cx="${cx}" cy="226" r="22.5" fill="none" stroke="#3d444a" stroke-opacity=".6" stroke-width="1.4"/>` +
    // crown
    `<path d="${ellipse(cx, 96, 75, 22)}" fill="url(#faceRadial)" stroke="#fff" stroke-opacity=".7"/>` +
    `<ellipse cx="170" cy="94" rx="22" ry="7" fill="#000" opacity=".1"/><ellipse cx="232" cy="94" rx="20" ry="6.5" fill="#000" opacity=".1"/>` +
    `<path d="M196 101L204 101L200 96Z" fill="#3d444a" opacity=".5"/>`
  );
};

PARTS.carburettor = () =>
  shadow(206, 346, 156, 13) +
  // slide tower and cap
  cylinderV(208, 78, 150, 42, 12, { side: 'url(#castH)', cap: 'url(#cast)' }) +
  cylinderV(208, 70, 86, 46, 13, { side: 'url(#chromeH)', cap: 'url(#faceRadial)' }) +
  barV(203, 30, 10, 40, 'url(#chromeH)', 2) +
  barV(199, 38, 18, 10, 'url(#accentH)', 2) +
  // main body
  solid(rrect(128, 132, 164, 118, 18), { depth: [6, 8], steps: 6, face: 'url(#cast)', edge: 'url(#castEdge)', extra: texture('grain', 0.6), bevel: 0.5 }) +
  // bell mouth intake on the left
  `<path d="M128 156L84 138V246L128 228Z" fill="url(#castH)"/>` +
  `<ellipse cx="84" cy="192" rx="18" ry="54" fill="url(#cast)" stroke="#fff" stroke-opacity=".6"/>` +
  `<ellipse cx="86" cy="192" rx="11" ry="38" fill="#14181b"/><ellipse cx="88" cy="192" rx="6" ry="24" fill="#000"/>` +
  // outlet spigot on the right
  barH(292, 166, 52, 52, 'url(#castH)', 8) +
  `<ellipse cx="344" cy="192" rx="10" ry="26" fill="url(#cast)"/><ellipse cx="345" cy="192" rx="6" ry="18" fill="#14181b"/>` +
  // float bowl
  solid('M146 250H274L264 312C262 324 252 330 240 330H180C168 330 158 324 156 312Z', { depth: [5, 6], steps: 5, face: 'url(#cast)', edge: 'url(#castEdge)' }) +
  [158, 262].map((x) => `<circle cx="${x}" cy="258" r="5" fill="url(#steel)" stroke="#3d444a" stroke-opacity=".5"/>`).join('') +
  `<circle cx="210" cy="320" r="6" fill="url(#brass)"/>` +
  // idle screw and fuel inlet
  `<g transform="translate(292 270) rotate(-20)">${barH(0, -6, 34, 12, 'url(#brassH)', 3)}${range(5)
    .map((i) => `<path d="M${4 + i * 5} -6V6" stroke="#6e5216" stroke-width="1"/>`)
    .join('')}</g>` +
  barH(108, 262, 40, 12, 'url(#steelV)', 4) +
  // choke lever
  solid('M150 140L110 112L118 102L160 128Z', { depth: [2, 4], steps: 3, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.3 });

PARTS.headlamp = () => {
  const cx = 200;
  const cy = 182;
  const facets = range(24)
    .map((i) => {
      const [x1, y1] = polar(cx, cy, 64, rad(i * 15));
      const [x2, y2] = polar(cx, cy, 118, rad(i * 15));
      return `<path d="M${pt(x1, y1)}L${pt(x2, y2)}" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>`;
    })
    .join('');
  return (
    shadow(206, 344, 150, 13) +
    // mounting ears
    solid(rrect(38, 166, 60, 34, 10) + circle(56, 183, 7), { depth: [4, 6], steps: 4, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.25 }) +
    solid(rrect(302, 166, 60, 34, 10) + circle(344, 183, 7), { depth: [4, 6], steps: 4, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.25 }) +
    // shell and chrome bezel
    `<circle cx="${cx + 6}" cy="${cy + 9}" r="146" fill="#0f1215"/>` +
    `<path d="${circle(cx, cy, 146)}${circle(cx, cy, 122)}" fill-rule="evenodd" fill="url(#chromeV)"/>` +
    `<circle cx="${cx}" cy="${cy}" r="145.5" fill="none" stroke="#fff" stroke-opacity=".6"/>` +
    `<circle cx="${cx}" cy="${cy}" r="134" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/>` +
    // reflector bowl and facets
    `<circle cx="${cx}" cy="${cy}" r="122" fill="url(#reflector)"/>` +
    facets +
    `<circle cx="${cx}" cy="${cy}" r="92" fill="none" stroke="#fff" stroke-opacity=".25"/>` +
    // LED ring (lit) with bloom
    `<circle cx="${cx}" cy="${cy}" r="104" fill="none" stroke="#fff6e4" stroke-width="12" opacity=".8" filter="url(#bloom)"/>` +
    `<circle cx="${cx}" cy="${cy}" r="104" fill="none" stroke="#ffffff" stroke-width="5"/>` +
    // projector lens
    `<circle cx="${cx}" cy="${cy}" r="58" fill="url(#chromeV)"/>` +
    `<circle cx="${cx}" cy="${cy}" r="47" fill="url(#lens)"/>` +
    `<ellipse cx="${cx - 14}" cy="${cy - 18}" rx="16" ry="9" fill="#fff" opacity=".55" transform="rotate(-30 ${cx - 14} ${cy - 18})"/>` +
    // glass reflections
    `<path d="M${cx - 96} ${cy - 40}A104 104 0 0 1 ${cx - 30} ${cy - 106}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="122" fill="url(#sheen)" opacity=".5"/>`
  );
};

PARTS.bulb = () => {
  const cx = 200;
  return (
    shadow(206, 343, 92, 11) +
    // prongs
    [-16, 0, 16].map((dx) => `<path d="${rrect(cx + dx - 4, 296, 8, 42, 2)}" fill="url(#copper)"/>`).join('') +
    // plastic base
    solid(rrect(cx - 38, 252, 76, 50, 8), { depth: [0, 4], steps: 3, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.25 }) +
    // metal collar and flange with tabs
    barV(cx - 30, 202, 60, 54, 'url(#steelH)', 4) +
    `<path d="M${cx - 64} 196H${cx + 64}L${cx + 58} 212H${cx - 58}Z" fill="url(#steelH)"/>` +
    `<path d="M${cx - 64} 196H${cx + 64}" stroke="#fff" stroke-opacity=".7"/>` +
    `<path d="M${cx - 80} 198H${cx - 60}L${cx - 62} 208H${cx - 78}Z" fill="url(#steel)"/>` +
    // glass envelope with filaments
    `<path d="M${cx - 2} 196V120M${cx + 10} 196V146M${cx - 14} 196V104" stroke="#9aa3ab" stroke-width="2"/>` +
    `<path d="M${cx - 14} 104q4 -4 8 0t8 0t8 0" fill="none" stroke="#d98a2b" stroke-width="3"/>` +
    `<path d="M${cx - 2} 146q4 -4 8 0t8 0" fill="none" stroke="#d98a2b" stroke-width="3"/>` +
    `<path d="M${cx - 26} 196V82A26 26 0 0 1 ${cx + 26} 82V196Z" fill="url(#glass)"/>` +
    `<path d="M${cx - 26} 82A26 26 0 0 1 ${cx + 26} 82V96H${cx - 26}Z" fill="url(#chromeH)" opacity=".9"/>` +
    `<path d="M${cx - 17} 100V186" stroke="#fff" stroke-opacity=".9" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M${cx - 26} 196V82A26 26 0 0 1 ${cx + 26} 82V196" fill="none" stroke="#7f8f9c" stroke-opacity=".6" stroke-width="1.2"/>`
  );
};

PARTS['spark-plug'] = () => {
  const cx = 200;
  const insulator = `M${cx - 17} 52H${cx + 17}` + range(5).map((i) => `C${cx + 25} ${66 + i * 20} ${cx + 25} ${72 + i * 20} ${cx + 18} ${80 + i * 20}`).join('') + `L${cx + 24} 196H${cx - 24}L${cx - 18} 160` + range(5).map((i) => `C${cx - 25} ${152 - i * 20} ${cx - 25} ${146 - i * 20} ${cx - 17} ${140 - i * 20}`).join('').replace(/C[^C]*$/, '') + 'Z';
  const threads = range(12).map((i) => `<path d="M${cx - 18} ${258 + i * 5.4}L${cx + 18} ${262 + i * 5.4}" stroke="#4d555c" stroke-opacity=".55" stroke-width="1.6"/>`).join('');
  return (
    shadow(206, 350, 74, 10) +
    // terminal nut
    barV(cx - 11, 22, 22, 36, 'url(#steelH)', 4) +
    `<path d="M${cx - 11} 34H${cx + 11}M${cx - 11} 40H${cx + 11}" stroke="#3d444a" stroke-opacity=".5"/>` +
    // ceramic insulator with ribs
    `<path d="${insulator}" fill="url(#ceramicH)"/>` +
    `<path d="M${cx - 9} 64V182" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>` +
    `<rect x="${cx - 22}" y="150" width="44" height="12" fill="url(#accentH)" opacity=".9"/>` +
    // crimp and hex
    `<path d="M${cx - 26} 194H${cx + 26}L${cx + 34} 206H${cx - 34}Z" fill="url(#steelH)"/>` +
    `<path d="M${cx - 40} 206H${cx - 18}V250H${cx - 40}Z" fill="#7c858d"/>` +
    `<path d="M${cx - 18} 206H${cx + 18}V250H${cx - 18}Z" fill="url(#steelH)"/>` +
    `<path d="M${cx + 18} 206H${cx + 40}V250H${cx + 18}Z" fill="#5b636a"/>` +
    `<path d="M${cx - 40} 206H${cx + 40}" stroke="#fff" stroke-opacity=".7"/>` +
    // gasket and threaded shell
    `<rect x="${cx - 26}" y="250" width="52" height="8" rx="3" fill="url(#steelH)"/>` +
    barV(cx - 18, 256, 36, 70, 'url(#steelH)', 3) +
    threads +
    // electrodes
    `<rect x="${cx - 4}" y="324" width="8" height="10" fill="url(#ceramicH)"/>` +
    `<path d="M${cx + 14} 326V342H${cx - 2}" fill="none" stroke="#8d959c" stroke-width="5" stroke-linejoin="round"/>`
  );
};

PARTS.wiring = () => {
  const colors = ['#d32f2f', '#f4c20d', '#2e7d32', '#1565c0', '#f5f5f5', '#212121'];
  const branch = (d, offsets, start) =>
    offsets
      .map((o, i) => {
        const color = colors[(start + i) % colors.length];
        return `<g transform="translate(0 ${o})">${tube(d, 7, { color, mid: color, hi: '#ffffff', hiOpacity: 0.45 })}</g>`;
      })
      .join('');
  const connector = (x, y, w, h, rot, fill = '#f2f0ea') =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">${solid(rrect(-w / 2, -h / 2, w, h, 4), { depth: [3, 5], steps: 4, face: fill === 'dark' ? 'url(#darkD)' : 'url(#paper)', edge: fill === 'dark' ? 'url(#darkEdge)' : 'url(#paperDark)', bevel: 0.4 })}${range(3)
      .map((i) => `<rect x="${-w / 2 + 6 + i * ((w - 12) / 3)}" y="${-h / 2 + 6}" width="${(w - 12) / 3 - 4}" height="${h - 12}" rx="1.5" fill="#000" opacity=".28"/>`)
      .join('')}</g>`;
  return (
    shadow(206, 344, 160, 13) +
    branch('M196 210C240 190 266 136 300 110', [-9, 0, 9], 0) +
    branch('M196 214C250 216 290 226 330 250', [-9, 0, 9], 2) +
    branch('M190 220C196 260 176 296 150 316', [-5, 5], 4) +
    tube('M48 270C90 262 140 238 200 214', 32, { color: '#0f1214', mid: '#22282d', hi: '#7b858d' }) +
    [86, 118, 150].map((x) => `<g transform="rotate(-24 ${x} ${262 - (x - 86) * 0.5})"><rect x="${x - 5}" y="${248 - (x - 86) * 0.5}" width="10" height="30" rx="3" fill="#050607"/><rect x="${x - 4}" y="${249 - (x - 86) * 0.5}" width="3" height="28" fill="#fff" opacity=".12"/></g>`).join('') +
    connector(308, 102, 58, 38, -38) +
    connector(340, 258, 60, 38, 28) +
    connector(142, 324, 50, 32, -52, 'dark') +
    connector(42, 274, 62, 46, -14, 'dark')
  );
};

PARTS.fork = () => {
  const leg = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    // top cap
    barV(-24, 0, 48, 20, 'url(#darkH)', 4) +
    `<path d="${hexagon(0, -1, 17, 0)}" fill="url(#steel)" transform="scale(1 .35) translate(0 -2)"/>` +
    // chrome stanchion
    barV(-18, 18, 36, 170, 'url(#chromeH)', 2) +
    // dust seal
    barV(-28, 184, 56, 18, 'url(#darkH)', 6) +
    // aluminium slider
    `<path d="M-27 200H27V296C27 310 17 318 5 318H-5C-17 318 -27 310 -27 296Z" fill="url(#aluH)"/>` +
    // caliper mount lugs and axle boss
    solid(`${rrect(18, 232, 34, 26, 9)}${circle(40, 245, 5.5)}`, { depth: [3, 4], steps: 3, face: 'url(#alu)' }) +
    solid(`${rrect(18, 280, 34, 26, 9)}${circle(40, 293, 5.5)}`, { depth: [3, 4], steps: 3, face: 'url(#alu)' }) +
    solid(`${circle(0, 298, 26)}${circle(0, 298, 11)}`, { depth: [3, 4], steps: 3, face: 'url(#alu)' }) +
    `<circle cx="0" cy="298" r="11" fill="url(#chromeV)"/>` +
    `</g>`;
  return shadow(214, 356, 124, 12) + leg(254, 16, 0.94) + leg(166, 30, 1);
};

PARTS.shock = () => {
  const cx = 200;
  const top = 108;
  const bottom = 290;
  const turns = 7;
  const r = 46;
  const p = (bottom - top) / turns;
  const eye = (y) => solid(circle(cx, y, 24) + circle(cx, y, 10), { depth: [3, 5], steps: 4, face: 'url(#darkD)', edge: 'url(#darkEdge)', bevel: 0.35 }) + `<circle cx="${cx}" cy="${y}" r="10" fill="none" stroke="url(#brass)" stroke-width="4"/>`;
  let backs = '';
  let fronts = '';
  for (const i of range(turns)) {
    const y = top + i * p;
    backs += `<path d="M${pt(cx + r, y + p / 2)}Q${pt(cx, y + p * 0.5 + 10)} ${pt(cx - r, y + p)}" fill="none" stroke="#7a5f00" stroke-width="12" stroke-linecap="round"/>`;
    const d = `M${pt(cx - r, y)}Q${pt(cx, y + p * 0.25 + 24)} ${pt(cx + r, y + p / 2)}`;
    fronts += `<path d="${d}" fill="none" stroke="#c9a200" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd60a" stroke-width="9" stroke-linecap="round" transform="translate(0 -1.5)"/><path d="${d}" fill="none" stroke="#fff3b8" stroke-width="2.5" stroke-linecap="round" transform="translate(0 -4.5)"/>`;
  }
  return (
    shadow(206, 356, 92, 11) +
    eye(46) +
    barV(cx - 24, 62, 48, 40, 'url(#darkH)', 6) +
    backs +
    barV(cx - 18, 96, 36, 140, 'url(#darkH)', 4) +
    barV(cx - 7, 232, 14, 74, 'url(#chromeH)', 3) +
    // spring seats
    `<path d="${ellipse(cx, top - 4, 54, 10)}" fill="url(#steelH)"/><path d="${ellipse(cx, top - 6, 54, 10)}" fill="url(#faceRadial)"/>` +
    fronts +
    `<path d="${ellipse(cx, bottom + 4, 54, 10)}" fill="url(#steelH)"/><path d="${ellipse(cx, bottom + 1, 54, 10)}" fill="url(#faceRadial)"/>` +
    eye(326)
  );
};

PARTS['oil-bottle'] = () => {
  const body = 'M128 140C128 122 146 112 172 104V84H228V104C254 112 272 122 272 140V318C272 330 262 338 250 338H150C138 338 128 330 128 318Z';
  return (
    shadow(206, 346, 100, 12) +
    // cap
    barV(166, 42, 68, 46, 'url(#accentH)', 6) +
    range(9).map((i) => `<path d="M${172 + i * 7} 50V82" stroke="#5c4800" stroke-opacity=".45" stroke-width="2"/>`).join('') +
    `<path d="${ellipse(200, 44, 34, 5)}" fill="#fff0a0"/>` +
    // bottle
    `<path d="${body}" fill="url(#darkH)"/>` +
    `<path d="M146 136V318" stroke="#fff" stroke-opacity=".22" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M152 140V310" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>` +
    // level window
    `<rect x="258" y="176" width="8" height="132" rx="4" fill="#000" opacity=".5"/><rect x="258" y="232" width="8" height="76" rx="4" fill="url(#oil)"/>` +
    // label
    `<path d="${rrect(140, 172, 112, 136, 8)}" fill="#f7f7f5"/>` +
    `<path d="M140 180A8 8 0 0 1 148 172H244A8 8 0 0 1 252 180V200H140Z" fill="url(#accent)"/>` +
    text(196, 191, 10, 'PREMIUM 4T', { fill: '#0a0a0b', spacing: 2 }) +
    text(196, 236, 21, 'ENGINE', { fill: '#0a0a0b' }) +
    text(196, 260, 21, 'OIL', { fill: '#0a0a0b' }) +
    `<rect x="160" y="274" width="72" height="1.5" fill="#0a0a0b" opacity=".3"/>` +
    text(196, 294, 11, '1 LITRE', { fill: '#57575e', weight: 700 }) +
    `<path d="${rrect(140, 172, 112, 136, 8)}" fill="url(#shade)" opacity=".5"/>`
  );
};

PARTS['oil-filter'] = () => {
  const cx = 200;
  const rx = 82;
  const ry = 24;
  const top = 100;
  const bottom = 300;
  const band = (y1, y2) => `M${cx - rx} ${y1}Q${cx} ${y1 + ry * 2} ${cx + rx} ${y1}V${y2}Q${cx} ${y2 + ry * 2} ${cx - rx} ${y2}Z`;
  const holes = range(8)
    .map((i) => {
      const a = rad(i * 45 + 22);
      return `<ellipse cx="${f(cx + 44 * Math.cos(a))}" cy="${f(top + 13 * Math.sin(a))}" rx="6" ry="2.4" fill="#1a1f23"/>`;
    })
    .join('');
  return (
    shadow(206, 333, 108, 12) +
    `<path d="M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}Z" fill="url(#darkH)"/>` +
    `<path d="${band(160, 238)}" fill="url(#accentH)"/>` +
    text(cx, 214, 20, 'OIL FILTER', { fill: '#0a0a0b', spacing: 1 }) +
    `<path d="M${cx - rx} ${bottom - 4}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom - 4}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>` +
    `<path d="M${cx - 60} ${top + 10}V${bottom}" stroke="#fff" stroke-opacity=".18" stroke-width="10"/>` +
    // base plate with gasket and threaded centre
    `<path d="${ellipse(cx, top, rx, ry)}" fill="url(#steel)" stroke="#fff" stroke-opacity=".6"/>` +
    `<path d="${ellipse(cx, top, 72, 20)}${ellipse(cx, top, 62, 16.5)}" fill-rule="evenodd" fill="#15191c"/>` +
    `<path d="${ellipse(cx, top - 1, 71, 19.5)}" fill="none" stroke="#fff" stroke-opacity=".15"/>` +
    holes +
    `<path d="${ellipse(cx, top, 20, 6.5)}" fill="url(#chromeV)"/><path d="${ellipse(cx, top + 1, 12, 4)}" fill="#0b0d0f"/>`
  );
};

PARTS['air-filter'] = () => {
  const P1 = [70, 166];
  const P2 = [262, 108];
  const P3 = [338, 176];
  const P4 = [146, 234];
  const T = 34;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const down = ([x, y]) => [x, y + T];
  const I1 = lerp(P1, P3, 0.08);
  const I2 = lerp(P2, P4, 0.08);
  const I3 = lerp(P3, P1, 0.08);
  const I4 = lerp(P4, P2, 0.08);
  const pleats = range(22)
    .map((i) => {
      const a = lerp(I1, I2, i / 22);
      const b = lerp(I1, I2, (i + 1) / 22);
      const c = lerp(I4, I3, (i + 1) / 22);
      const d = lerp(I4, I3, i / 22);
      return `<path d="${poly([a, b, c, d])}" fill="url(#${i % 2 ? 'paperDark' : 'paper'})"/>`;
    })
    .join('');
  return (
    shadow(206, 282, 170, 16) +
    `<path d="${poly([P4, P3, down(P3), down(P4)])}" fill="url(#darkV)"/>` +
    `<path d="${poly([P1, P4, down(P4), down(P1)])}" fill="#0c0f11"/>` +
    `<path d="${poly([P1, P2, P3, P4])}" fill="url(#darkD)"/>` +
    `<path d="${poly([P1, P2, P3, P4])}" fill="url(#grain)" opacity=".7"/>` +
    pleats +
    `<path d="${poly([I1, I2, I3, I4])}" fill="url(#shade)" opacity=".5"/>` +
    `<path d="${poly([I1, I2, I3, I4])}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>` +
    `<path d="M${pt(...P1)}L${pt(...P2)}L${pt(...P3)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>` +
    `<path d="${poly([lerp(P4, P3, 0.38), lerp(P4, P3, 0.62), down(lerp(P4, P3, 0.62)), down(lerp(P4, P3, 0.38))])}" fill="url(#accentV)" opacity=".95"/>`
  );
};

PARTS.generic = () => {
  const threads = range(18).map((i) => `<path d="M136 ${136 + i * 9}L184 ${142 + i * 9}" stroke="#4d555c" stroke-opacity=".55" stroke-width="2"/>`).join('');
  return (
    shadow(214, 338, 150, 13) +
    // bolt: shank, washer face, hex head
    barV(136, 116, 48, 214, 'url(#steelH)', 6) +
    threads +
    `<path d="M120 112H200L196 124H124Z" fill="url(#steelH)"/>` +
    `<path d="M106 56H130V114H106Z" fill="#7c858d"/><path d="M130 56H190V114H130Z" fill="url(#steelH)"/><path d="M190 56H214V114H190Z" fill="#5b636a"/>` +
    `<path d="M106 56L118 46H202L214 56Z" fill="url(#faceRadial)"/>` +
    // nut lying beside it
    solid(hexagon(290, 270, 50, 0) + circle(290, 270, 24), { depth: [8, 12], steps: 10 }) +
    `<circle cx="290" cy="270" r="38" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/>` +
    range(4).map((i) => `<circle cx="290" cy="270" r="${24 - i * 1.2}" fill="none" stroke="#3d444a" stroke-opacity=".25" transform="translate(${i * 2} ${i * 3})"/>`).join('') +
    // washer
    solid(circle(292, 150, 34) + circle(292, 150, 15), { depth: [3, 4], steps: 3, face: 'url(#faceRadial)' })
  );
};

/* ───────────── output ───────────── */

/** Low, flat parts sit high in their box; nudge them to the optical centre. */
const OFFSET_Y = { belt: 24, "air-filter": 34, lever: 24, "disc-pad": 10, grip: 14, chain: 6 };

function document(body) {
  const used = Object.entries(MATERIALS)
    .filter(([id]) => body.includes(`#${id})`) || body.includes(`url(#${id})`))
    .map(([, def]) => def)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>${used}</defs>${body}</svg>\n`;
}

mkdirSync(OUT, { recursive: true });
const svgs = {};
for (const [name, draw] of Object.entries(PARTS)) {
  uid = 0;
  const dy = OFFSET_Y[name] ?? 0;
  svgs[name] = document(dy ? `<g transform="translate(0 ${dy})">${draw()}</g>` : draw());
  writeFileSync(join(OUT, `${name}.svg`), svgs[name]);
}
console.log(`Wrote ${Object.keys(PARTS).length} renders to ${OUT}`);

// Mobile copies (sharp ships with Next.js; skipped when it is unavailable).
let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('sharp not found: skipped the mobile WebP renders');
}
if (sharp) {
  mkdirSync(MOBILE_OUT, { recursive: true });
  for (const [name, svg] of Object.entries(svgs)) {
    await sharp(Buffer.from(svg), { density: 144 * (MOBILE_PX / 400) }).resize(MOBILE_PX, MOBILE_PX).webp({ quality: 86, alphaQuality: 90 }).toFile(join(MOBILE_OUT, `${name}.webp`));
  }
  console.log(`Wrote ${Object.keys(svgs).length} WebP renders to ${MOBILE_OUT}`);
}
