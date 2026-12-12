/**
 * Shared mascot "family DNA": the eyes, mouths, cheeks, arms, feet and little
 * decorations every character is built from. Keeping these shared is what makes
 * the five characters feel like one family while their bodies, props and poses
 * stay unique (see characters.tsx).
 */
import type { ReactNode } from 'react';

export const INK = '#3B2A22';
export const CREAM = '#FFF5E1';
export const CHEEK = '#F59A9A';
export const MOUTH = '#8A3B2E';
export const TONGUE = '#F58C8C';
export const PLATE = '#FFFFFF';
export const PLATE_RIM = '#CFC4B4';

export type Pt = [number, number];

export type EyeKind = 'dot' | 'wide' | 'happy' | 'closed' | 'squint';
export type MouthKind = 'smile' | 'grin' | 'o' | 'wavy' | 'small' | 'flat';

export interface Palette {
  base: string;
  deep: string;
  light: string;
  soft: string;
}

/* ---------- face ---------- */

export function Eye({ at, kind, size = 1, look = [0, 0] }: { at: Pt; kind: EyeKind; size?: number; look?: Pt }) {
  const [x0, y0] = at;
  const x = x0 + look[0];
  const y = y0 + look[1];
  const s = size;
  switch (kind) {
    case 'happy':
      return <path d={`M ${x0 - 6 * s} ${y0 + 2} Q ${x0} ${y0 - 7 * s} ${x0 + 6 * s} ${y0 + 2}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
    case 'closed':
      return <path d={`M ${x0 - 6 * s} ${y0 - 1} Q ${x0} ${y0 + 5 * s} ${x0 + 6 * s} ${y0 - 1}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
    case 'squint':
      return <path d={`M ${x0 - 5.5 * s} ${y0} L ${x0 + 5.5 * s} ${y0}`} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />;
    case 'wide':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={5.8 * s} ry={7.2 * s} fill={INK} />
          <circle cx={x + 2 * s} cy={y - 2.6 * s} r={2.3 * s} fill="#fff" />
          <circle cx={x - 2 * s} cy={y + 2.6 * s} r={1 * s} fill="#fff" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx={x} cy={y} rx={4.6 * s} ry={5.9 * s} fill={INK} />
          <circle cx={x + 1.6 * s} cy={y - 2.2 * s} r={1.8 * s} fill="#fff" />
        </g>
      );
  }
}

export function Mouth({ at, kind }: { at: Pt; kind: MouthKind }) {
  const [x, y] = at;
  switch (kind) {
    case 'grin':
      return (
        <g>
          <path d={`M ${x - 10} ${y - 1} Q ${x} ${y + 16} ${x + 10} ${y - 1} Z`} fill={MOUTH} stroke={MOUTH} strokeWidth={2} strokeLinejoin="round" />
          <ellipse cx={x} cy={y + 6.5} rx={4.6} ry={2.6} fill={TONGUE} />
        </g>
      );
    case 'o':
      return <ellipse cx={x} cy={y + 2} rx={4.2} ry={5.2} fill={MOUTH} />;
    case 'wavy':
      return <path d={`M ${x - 8} ${y + 1} Q ${x - 4} ${y - 3} ${x} ${y + 1} Q ${x + 4} ${y + 5} ${x + 8} ${y + 1}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />;
    case 'small':
      return <path d={`M ${x - 4.5} ${y} Q ${x} ${y + 4.5} ${x + 4.5} ${y}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />;
    case 'flat':
      return <path d={`M ${x - 5} ${y + 1} L ${x + 5} ${y + 1}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />;
    default:
      return <path d={`M ${x - 7.5} ${y} Q ${x} ${y + 8} ${x + 7.5} ${y}`} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />;
  }
}

export function Cheeks({ l, r }: { l: Pt; r: Pt }) {
  return (
    <g fill={CHEEK} opacity={0.6}>
      <ellipse cx={l[0]} cy={l[1]} rx={7.5} ry={4.6} />
      <ellipse cx={r[0]} cy={r[1]} rx={7.5} ry={4.6} />
    </g>
  );
}

/* ---------- limbs ---------- */

export interface ArmSpec {
  /** angle in degrees: 0 = right, 90 = down, -90 = up */
  a: number;
  len?: number;
  /** draw in front of the body (e.g. hugging, hand on chin) */
  front?: boolean;
}

export function handPos(shoulder: Pt, arm: ArmSpec, defaultLen: number): Pt {
  const len = arm.len ?? defaultLen;
  const rad = (arm.a * Math.PI) / 180;
  return [shoulder[0] + len * Math.cos(rad), shoulder[1] + len * Math.sin(rad)];
}

export function Arm({ from, to, pal, side }: { from: Pt; to: Pt; pal: Palette; side: 'l' | 'r' }) {
  return (
    <g className={`m-arm m-arm-${side}`} style={{ transformOrigin: `${from[0]}px ${from[1]}px` }}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={pal.deep} strokeWidth={20} strokeLinecap="round" />
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={pal.base} strokeWidth={13} strokeLinecap="round" />
    </g>
  );
}

export function Feet({ xs, y, pal }: { xs: [number, number]; y: number; pal: Palette }) {
  return (
    <g>
      {xs.map((x) => (
        <ellipse key={x} cx={x} cy={y} rx={14} ry={9} fill={pal.base} stroke={pal.deep} strokeWidth={3.5} />
      ))}
    </g>
  );
}

/* ---------- decorations ---------- */

export function Sparkle({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <path
      className="m-twinkle"
      d={`M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`}
      fill={fill}
    />
  );
}

export function Confetti({ pal }: { pal: Palette }) {
  const bits: { x: number; y: number; r: number; c: string; shape: 'c' | 'r' }[] = [
    { x: 30, y: 40, r: 5, c: '#F28B65', shape: 'r' },
    { x: 62, y: 18, r: 4, c: pal.base, shape: 'c' },
    { x: 182, y: 22, r: 5, c: '#83B9E8', shape: 'r' },
    { x: 214, y: 52, r: 4, c: '#F9C63D', shape: 'c' },
    { x: 20, y: 96, r: 3.5, c: '#83B98A', shape: 'c' },
    { x: 222, y: 104, r: 4, c: '#A88BD4', shape: 'r' },
    { x: 150, y: 12, r: 3, c: pal.deep, shape: 'c' },
  ];
  return (
    <g className="m-confetti">
      {bits.map((b, i) =>
        b.shape === 'c' ? (
          <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={b.c} style={{ animationDelay: `${i * 0.12}s` }} />
        ) : (
          <g key={i} transform={`rotate(${i * 37} ${b.x} ${b.y})`}>
            <rect x={b.x - b.r} y={b.y - b.r / 2} width={b.r * 2} height={b.r} rx={1.5} fill={b.c} style={{ animationDelay: `${i * 0.12}s` }} />
          </g>
        ),
      )}
      <Sparkle x={104} y={24} s={8} fill="#F9C63D" />
      <Sparkle x={200} y={84} s={6} fill={pal.base} />
    </g>
  );
}

export function ThoughtBubble({ at, pal }: { at: Pt; pal: Palette }) {
  const [x, y] = at;
  return (
    <g className="m-float" fill="#fff" stroke={pal.deep} strokeWidth={2.5}>
      <circle cx={x - 16} cy={y + 22} r={3.5} />
      <circle cx={x - 8} cy={y + 12} r={5.5} />
      <ellipse cx={x + 8} cy={y - 6} rx={17} ry={13} />
      <g stroke="none" fill={pal.deep}>
        <circle cx={x} cy={y - 6} r={2.4} />
        <circle cx={x + 8} cy={y - 6} r={2.4} />
        <circle cx={x + 16} cy={y - 6} r={2.4} />
      </g>
    </g>
  );
}

export function Mark({ at, char, pal }: { at: Pt; char: '?' | '!'; pal: Palette }) {
  return (
    <g className="m-float">
    <text
      x={at[0]}
      y={at[1]}
      fontFamily="'Fredoka Variable', 'Fredoka', system-ui, sans-serif"
      fontWeight={700}
      fontSize={34}
      fill={pal.deep}
      textAnchor="middle"
      transform={`rotate(12 ${at[0]} ${at[1]})`}
    >
      {char}
    </text>
    </g>
  );
}

export function SweatDrop({ at }: { at: Pt }) {
  const [x, y] = at;
  return <path className="m-float" d={`M ${x} ${y - 9} C ${x + 6} ${y - 1}, ${x + 6} ${y + 5}, ${x} ${y + 5} C ${x - 6} ${y + 5}, ${x - 6} ${y - 1}, ${x} ${y - 9} Z`} fill="#BFE3FF" stroke="#6FA8DC" strokeWidth={2} />;
}

/* ---------- food props ---------- */

/** A simple plate with a modest serving (Copycat). */
export function SimplePlate({ at }: { at: Pt }) {
  const [x, y] = at;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={21} ry={6.5} fill={PLATE} stroke={PLATE_RIM} strokeWidth={2.5} />
      <path d={`M ${x - 11} ${y - 1} C ${x - 10} ${y - 10}, ${x - 2} ${y - 12}, ${x + 1} ${y - 9} C ${x + 6} ${y - 11}, ${x + 11} ${y - 6}, ${x + 11} ${y - 1} Z`} fill="#FFFBF0" stroke="#D8CCB8" strokeWidth={1.8} />
      <ellipse cx={x + 5} cy={y - 5} rx={4.5} ry={2.8} fill="#F2B63A" />
      <circle cx={x - 5} cy={y - 6} r={2} fill="#6DB56F" />
    </g>
  );
}

/** Generic decorative wrapper for a set of props */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <g className={className}>{children}</g>;
}
