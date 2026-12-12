/**
 * THE FIVE MASCOTS
 * ----------------
 * Each character = one body silhouette + one signature food prop + its own
 * facial expression and pose set. All drawn on a 240×240 canvas, standing on
 * the ground at y ≈ 214.
 *
 *  Optimist        round sunny ball with a flame tuft, plate heaped sky-high
 *  Food Collector  wide pleated dumpling (momo) presenting a loaded thali,
 *                  little snacks orbiting around it
 *  Copycat         droplet with a curl, always shadowed by a mini mirror-twin
 *                  holding the exact same plate
 *  Overestimator   tall cautious marshmallow in a knit beanie, hugging a
 *                  mountain of rice (with a summit flag)
 *  Experimentalist lopsided leaf-sprout blob leaning in to inspect a tasting
 *                  spoon, mystery bowl in the other hand
 */
import type { ReactNode } from 'react';
import type { PersonalityId } from '../quiz/personalities';
import {
  PLATE,
  PLATE_RIM,
  SimplePlate,
  Sparkle,
  type ArmSpec,
  type EyeKind,
  type MouthKind,
  type Palette,
  type Pt,
} from './parts';

export const POSES = ['main', 'happy', 'curious', 'thinking', 'celebrate'] as const;
export type Pose = (typeof POSES)[number];

export type Extra = 'confetti' | 'thought' | 'question' | 'exclaim' | 'sparkles' | 'sweat';

export interface PoseSpec {
  armL: ArmSpec;
  armR: ArmSpec;
  eyes: EyeKind | [EyeKind, EyeKind];
  look?: Pt;
  mouth: MouthKind;
  brows?: 'worried' | 'raised' | 'quirk';
  /** show the signature food prop */
  prop?: boolean;
  extras?: Extra[];
  /** whole-body lean in degrees (positive = clockwise) */
  tilt?: number;
}

export interface PropCtx {
  pose: Pose;
  hands: { l: Pt; r: Pt };
  pal: Palette;
}

export interface CharacterSpec {
  body: string;
  behind?: (pal: Palette) => ReactNode;
  over?: (pal: Palette) => ReactNode;
  face: { cx: number; cy: number; rx: number; ry: number; rot?: number };
  shine: { cx: number; cy: number; rx: number; ry: number; rot: number };
  eyes: { l: Pt; r: Pt; size?: [number, number] };
  mouth: Pt;
  cheeks: { l: Pt; r: Pt };
  shoulders: { l: Pt; r: Pt };
  armLen: number;
  feet: [number, number];
  /** where floating marks / thought bubbles / sweat appear */
  marks: { mark: Pt; thought: Pt; sweat?: Pt };
  /** Signature prop: `behind` is drawn before the body, `front` after the face, `top` after front arms */
  prop?: (ctx: PropCtx) => { behind?: ReactNode; front?: ReactNode; top?: ReactNode };
  /** decorative pieces that float around the character (always shown with the prop) */
  floaters?: (pal: Palette) => ReactNode;
  poses: Record<Pose, PoseSpec>;
  /** Optional composition (Copycat's mirror twin) */
  layout?: { main: string; twin: string };
}

const CELEBRATE_ARMS = { armL: { a: -128, len: 36 }, armR: { a: -52, len: 36 } };

/* ═════════════════════════ 1. OPTIMIST ═════════════════════════ */

function HeapedPlate({ at }: { at: Pt }) {
  const [x, y] = at;
  return (
    <g>
      {/* falling bits: the plate is a little TOO full */}
      <circle className="m-drip" cx={x + 22} cy={y + 13} r={3} fill="#6DB56F" />
      <circle className="m-drip m-drip-2" cx={x + 14} cy={y + 22} r={2.6} fill="#F2B63A" />
      <ellipse cx={x} cy={y} rx={25} ry={7.5} fill={PLATE} stroke={PLATE_RIM} strokeWidth={2.5} />
      <ellipse cx={x} cy={y - 0.5} rx={18} ry={4.5} fill="#F4EFE6" />
      <path
        d={`M ${x - 20} ${y - 1} C ${x - 22} ${y - 14}, ${x - 14} ${y - 20}, ${x - 9} ${y - 22} C ${x - 8} ${y - 36}, ${x + 7} ${y - 38}, ${x + 9} ${y - 25} C ${x + 18} ${y - 24}, ${x + 23} ${y - 12}, ${x + 20} ${y - 1} Z`}
        fill="#FFFBF0"
        stroke="#D8CCB8"
        strokeWidth={2}
      />
      <path d={`M ${x + 2} ${y - 13} C ${x + 6} ${y - 19}, ${x + 16} ${y - 17}, ${x + 17} ${y - 9} C ${x + 14} ${y - 5}, ${x + 4} ${y - 6}, ${x + 2} ${y - 13} Z`} fill="#F2B63A" />
      <circle cx={x - 10} cy={y - 12} r={2.7} fill="#6DB56F" />
      <circle cx={x - 2} cy={y - 26} r={2.5} fill="#6DB56F" />
      <circle cx={x + 5} cy={y - 30} r={2.2} fill="#6DB56F" />
      <rect x={x - 14} y={y - 7} width={7} height={3.6} rx={1.5} fill="#F28B65" transform={`rotate(-20 ${x - 10} ${y - 5})`} />
    </g>
  );
}

const optimist: CharacterSpec = {
  body: 'M 46 140 C 46 98, 80 72, 120 72 C 160 72, 194 98, 194 140 C 194 184, 162 210, 120 210 C 78 210, 46 184, 46 140 Z',
  behind: (pal) => (
    <path
      d="M 102 84 C 92 66, 102 52, 110 62 C 110 44, 128 40, 128 58 C 136 46, 152 54, 140 82 Z"
      fill={pal.base}
      stroke={pal.deep}
      strokeWidth={4}
      strokeLinejoin="round"
    />
  ),
  face: { cx: 120, cy: 148, rx: 52, ry: 42 },
  shine: { cx: 80, cy: 104, rx: 16, ry: 9, rot: -35 },
  eyes: { l: [102, 140], r: [138, 140] },
  mouth: [120, 159],
  cheeks: { l: [87, 156], r: [153, 156] },
  shoulders: { l: [60, 134], r: [180, 134] },
  armLen: 34,
  feet: [94, 146],
  marks: { mark: [196, 74], thought: [190, 60], sweat: [166, 112] },
  prop: ({ hands }) => ({
    front: (
      <g transform={`translate(${hands.r[0]} ${hands.r[1] - 7}) scale(1.3)`}>
        <HeapedPlate at={[0, 0]} />
      </g>
    ),
  }),
  poses: {
    // Arms flung wide, plate held high: "I can definitely finish this."
    main: { armL: { a: -150, len: 36 }, armR: { a: -42, len: 34 }, eyes: 'dot', mouth: 'grin', prop: true, extras: ['sparkles'] },
    happy: { armL: { a: -158, len: 36 }, armR: { a: -42, len: 34 }, eyes: 'happy', mouth: 'grin', prop: true },
    curious: { armL: { a: 150 }, armR: { a: 30 }, eyes: 'wide', mouth: 'o', extras: ['exclaim'] },
    thinking: { armL: { a: 135 }, armR: { a: -98, len: 46 }, eyes: 'dot', look: [-2, -3], mouth: 'wavy', extras: ['thought'] },
    celebrate: { ...CELEBRATE_ARMS, eyes: 'happy', mouth: 'grin', extras: ['confetti'] },
  },
};

/* ══════════════════════ 2. FOOD COLLECTOR ══════════════════════ */

function Thali({ at }: { at: Pt }) {
  const [x, y] = at;
  const bowl = (bx: number, by: number, fill: string) => (
    <g key={`${bx}`}>
      <ellipse cx={bx} cy={by + 1.5} rx={9.5} ry={5} fill="#D9D2C6" />
      <ellipse cx={bx} cy={by} rx={9} ry={4.4} fill="#F7F3EC" stroke="#B9AE9F" strokeWidth={1.5} />
      <ellipse cx={bx} cy={by} rx={6.8} ry={2.9} fill={fill} />
    </g>
  );
  return (
    <g>
      <ellipse cx={x} cy={y} rx={47} ry={13} fill="#E7E0D4" stroke="#B9AE9F" strokeWidth={2.5} />
      <ellipse cx={x} cy={y - 1} rx={40} ry={9.5} fill="#F5F1EA" />
      {bowl(x - 27, y - 2, '#F2B63A')}
      {bowl(x - 10, y - 6, '#6DB56F')}
      {bowl(x + 9, y - 6, '#D9573B')}
      {bowl(x + 27, y - 2, '#FFFFFF')}
      {/* roti + rice in the middle */}
      <path d={`M ${x - 12} ${y + 6} A 9 5 0 0 1 ${x + 4} ${y + 6} Z`} fill="#E8B872" stroke="#C48E45" strokeWidth={1.3} />
      <path d={`M ${x + 2} ${y + 6} C ${x + 3} ${y}, ${x + 14} ${y}, ${x + 15} ${y + 6} Z`} fill="#FFFDF7" stroke="#D8CCB8" strokeWidth={1.3} />
    </g>
  );
}

function SnackOrbit() {
  return (
    <g>
      {/* samosa */}
      <g className="m-float" style={{ animationDelay: '0s' }}>
        <path d="M 22 92 L 44 86 L 36 66 Z" fill="#E9A94B" stroke="#B9741F" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M 30 84 L 38 82" stroke="#B9741F" strokeWidth={1.6} strokeLinecap="round" />
      </g>
      {/* ladoo */}
      <g className="m-float" style={{ animationDelay: '0.6s' }}>
        <circle cx={206} cy={68} r={10} fill="#F5A623" stroke="#C47A0B" strokeWidth={2.5} />
        <circle cx={203} cy={65} r={1.4} fill="#C47A0B" />
        <circle cx={209} cy={70} r={1.4} fill="#C47A0B" />
        <circle cx={204} cy={72} r={1.2} fill="#C47A0B" />
      </g>
      {/* jalebi swirl */}
      <g className="m-float" style={{ animationDelay: '1.1s' }}>
        <path d="M 212 132 m -9 0 a 9 9 0 1 0 9 -9 a 6 6 0 1 0 -6 6 a 3 3 0 1 0 3 -3" fill="none" stroke="#F28B1F" strokeWidth={4} strokeLinecap="round" />
      </g>
      {/* chilli */}
      <g className="m-float" style={{ animationDelay: '1.6s' }}>
        <path d="M 18 132 C 22 146, 34 152, 44 148 C 36 146, 28 140, 26 130 Z" fill="#E24C3C" stroke="#A82E22" strokeWidth={2} strokeLinejoin="round" />
        <path d="M 26 130 C 24 126, 22 124, 18 124" fill="none" stroke="#3F7D48" strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  );
}

const foodCollector: CharacterSpec = {
  body: 'M 38 192 C 28 152, 52 110, 90 94 Q 97 75 109 86 Q 118 64 130 84 Q 142 74 148 92 C 188 108, 214 150, 204 192 C 198 214, 44 216, 38 192 Z',
  over: (pal) => (
    <g fill="none" stroke={pal.deep} strokeWidth={2.6} strokeLinecap="round" opacity={0.55}>
      <path d="M 99 92 Q 104 102 112 106" />
      <path d="M 119 82 Q 121 94 122 104" />
      <path d="M 140 90 Q 137 99 132 106" />
    </g>
  ),
  face: { cx: 122, cy: 152, rx: 58, ry: 37 },
  shine: { cx: 72, cy: 132, rx: 15, ry: 8, rot: -50 },
  eyes: { l: [102, 146], r: [142, 146] },
  mouth: [122, 164],
  cheeks: { l: [85, 160], r: [159, 160] },
  shoulders: { l: [50, 166], r: [194, 166] },
  armLen: 32,
  feet: [90, 154],
  marks: { mark: [196, 96], thought: [186, 70] },
  prop: ({ pose }) =>
    pose === 'main' || pose === 'happy' ? { front: <Thali at={[122, 201]} /> } : {},
  floaters: () => <SnackOrbit />,
  poses: {
    // Presenting a fully loaded thali, snacks orbiting: wants ALL of it
    main: { armL: { a: 50, len: 43, front: true }, armR: { a: 130, len: 43, front: true }, eyes: 'wide', look: [0, -1], mouth: 'grin', prop: true },
    happy: { armL: { a: 50, len: 43, front: true }, armR: { a: 130, len: 43, front: true }, eyes: 'happy', mouth: 'grin', prop: true },
    curious: { armL: { a: 165 }, armR: { a: -30 }, eyes: 'wide', look: [3, -2], mouth: 'o', prop: true, extras: ['question'] },
    thinking: { armL: { a: 120 }, armR: { a: -100, len: 48 }, eyes: 'dot', look: [-2, -3], mouth: 'wavy', extras: ['thought'] },
    celebrate: { ...CELEBRATE_ARMS, eyes: 'happy', mouth: 'grin', prop: true, extras: ['confetti'] },
  },
};

/* ═════════════════════════ 3. COPYCAT ═════════════════════════ */

const copycat: CharacterSpec = {
  body: 'M 120 58 C 132 84, 184 104, 184 154 C 184 196, 154 212, 120 212 C 86 212, 56 196, 56 154 C 56 104, 108 84, 120 58 Z',
  behind: (pal) => (
    <path d="M 120 60 C 114 46, 124 36, 134 42 C 138 45, 136 52, 130 51" fill="none" stroke={pal.deep} strokeWidth={5} strokeLinecap="round" />
  ),
  face: { cx: 120, cy: 154, rx: 47, ry: 38 },
  shine: { cx: 88, cy: 118, rx: 13, ry: 8, rot: -55 },
  eyes: { l: [104, 148], r: [136, 148] },
  mouth: [120, 167],
  cheeks: { l: [88, 162], r: [152, 162] },
  shoulders: { l: [64, 156], r: [176, 156] },
  armLen: 32,
  feet: [98, 142],
  marks: { mark: [60, 70], thought: [52, 60] },
  prop: ({ hands }) => ({ front: <SimplePlate at={[hands.r[0], hands.r[1] - 6]} /> }),
  poses: {
    // Side-eyeing the mini twin, both holding the very same plate
    main: { armL: { a: 125 }, armR: { a: -35 }, eyes: 'dot', look: [4, 0], mouth: 'small', brows: 'raised', prop: true },
    happy: { armL: { a: 135 }, armR: { a: -35 }, eyes: 'happy', mouth: 'smile', prop: true },
    curious: { armL: { a: 135 }, armR: { a: 45 }, eyes: 'wide', look: [4, -1], mouth: 'o', extras: ['question'] },
    thinking: { armL: { a: 130 }, armR: { a: -100, len: 44 }, eyes: 'dot', look: [3, -3], mouth: 'wavy', extras: ['thought'] },
    celebrate: { ...CELEBRATE_ARMS, eyes: 'happy', mouth: 'grin', extras: ['confetti'] },
  },
  // main character slightly smaller and left; the twin is a mirrored mini copy on the right
  layout: { main: 'translate(-11.2 31.4) scale(0.86)', twin: 'translate(258.8 125.4) scale(-0.44 0.44)' },
};

/* ══════════════════════ 4. OVERESTIMATOR ══════════════════════ */

function RiceMountain() {
  const x = 120;
  const y = 204;
  return (
    <g>
      {/* bowl */}
      <path d={`M ${x - 42} ${y} Q ${x - 38} ${y + 20}, ${x} ${y + 20} Q ${x + 38} ${y + 20}, ${x + 42} ${y} Z`} fill="#F3EEE6" stroke="#B9AE9F" strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M ${x - 31} ${y + 9} Q ${x} ${y + 14} ${x + 31} ${y + 9}`} stroke="#83B9E8" strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* the mountain */}
      <path
        d={`M ${x - 40} ${y} C ${x - 38} ${y - 12}, ${x - 28} ${y - 15}, ${x - 22} ${y - 20} C ${x - 15} ${y - 28}, ${x - 7} ${y - 34}, ${x + 1} ${y - 34} C ${x + 9} ${y - 34}, ${x + 14} ${y - 26}, ${x + 21} ${y - 20} C ${x + 29} ${y - 15}, ${x + 38} ${y - 10}, ${x + 40} ${y} Z`}
        fill="#FFFDF7"
        stroke="#D8CCB8"
        strokeWidth={2.2}
      />
      <g fill="#E6DCCB">
        {[
          [-22, -8], [-9, -15], [5, -22], [15, -10], [-28, -2], [26, -4], [-2, -5], [-12, -26],
        ].map(([dx, dy], i) => (
          <ellipse key={i} cx={x + dx} cy={y + dy} rx={2.4} ry={1.2} transform={`rotate(${i * 40} ${x + dx} ${y + dy})`} />
        ))}
      </g>
      {/* summit flag, planted proudly on top */}
      <line x1={x - 1} y1={y - 33} x2={x - 18} y2={y - 54} stroke="#8A6A52" strokeWidth={2.6} strokeLinecap="round" />
      <path d={`M ${x - 18} ${y - 54} L ${x - 33} ${y - 47} L ${x - 16} ${y - 42} Z`} fill="#F28B65" stroke="#C25432" strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

const overestimator: CharacterSpec = {
  body: 'M 62 204 C 56 160, 56 112, 70 88 C 86 58, 154 58, 170 88 C 184 112, 184 160, 178 204 C 174 216, 66 216, 62 204 Z',
  over: (pal) => (
    <g>
      {/* knit beanie: always prepared */}
      <path d="M 70 92 C 70 50, 170 50, 170 92 Z" fill={pal.deep} />
      <rect x={64} y={84} width={112} height={16} rx={8} fill={pal.deep} stroke="#58388F" strokeWidth={2.5} />
      <g stroke="#58388F" strokeWidth={2} opacity={0.7}>
        {[78, 90, 102, 114, 126, 138, 150, 162].map((x) => (
          <line key={x} x1={x} y1={87} x2={x} y2={97} />
        ))}
      </g>
      <circle cx={120} cy={52} r={11} fill={pal.light} stroke={pal.deep} strokeWidth={3} />
    </g>
  ),
  face: { cx: 120, cy: 128, rx: 45, ry: 31 },
  shine: { cx: 78, cy: 118, rx: 8, ry: 14, rot: 10 },
  eyes: { l: [104, 122], r: [136, 122] },
  mouth: [120, 140],
  cheeks: { l: [91, 135], r: [149, 135] },
  shoulders: { l: [68, 150], r: [172, 150] },
  armLen: 32,
  feet: [96, 144],
  marks: { mark: [194, 70], thought: [184, 52], sweat: [160, 106] },
  prop: ({ pose }) => (pose === 'main' || pose === 'happy' ? { front: <RiceMountain /> } : {}),
  poses: {
    // Hugging the rice mountain close, slightly worried: just in case
    main: { armL: { a: 66, len: 52, front: true }, armR: { a: 114, len: 52, front: true }, eyes: 'dot', look: [1, 1], mouth: 'wavy', brows: 'worried', prop: true, extras: ['sweat'] },
    happy: { armL: { a: 66, len: 52, front: true }, armR: { a: 114, len: 52, front: true }, eyes: 'happy', mouth: 'smile', prop: true },
    curious: { armL: { a: 140 }, armR: { a: 40 }, eyes: 'wide', mouth: 'o', brows: 'raised', extras: ['question'] },
    thinking: { armL: { a: 120 }, armR: { a: -95, len: 48 }, eyes: 'dot', look: [-2, -3], mouth: 'flat', brows: 'worried', extras: ['thought'] },
    celebrate: { ...CELEBRATE_ARMS, eyes: 'happy', mouth: 'grin', extras: ['confetti'] },
  },
};

/* ═════════════════════ 5. EXPERIMENTALIST ═════════════════════ */

function TastingSpoon({ at }: { at: Pt }) {
  const [x, y] = at;
  return (
    <g>
      <line x1={x} y1={y + 4} x2={x + 6} y2={y - 26} stroke="#9AA3AD" strokeWidth={4.5} strokeLinecap="round" />
      <ellipse cx={x + 7.5} cy={y - 33} rx={9.5} ry={7} fill="#DDE3E8" stroke="#8C96A0" strokeWidth={2} transform={`rotate(10 ${x + 7.5} ${y - 33})`} />
      <ellipse cx={x + 7.5} cy={y - 35} rx={6} ry={3.6} fill="#9B6FD0" />
      <Sparkle x={x + 22} y={y - 44} s={6} fill="#F9C63D" />
    </g>
  );
}

function MysteryBowl({ at }: { at: Pt }) {
  const [x, y] = at;
  return (
    <g>
      <path d={`M ${x - 7} ${y - 10} C ${x - 12} ${y - 16}, ${x - 2} ${y - 20}, ${x - 6} ${y - 26}`} fill="none" stroke="#C9BBA8" strokeWidth={2.5} strokeLinecap="round" className="m-steam" />
      <path d={`M ${x + 5} ${y - 10} C ${x} ${y - 16}, ${x + 10} ${y - 20}, ${x + 6} ${y - 26}`} fill="none" stroke="#C9BBA8" strokeWidth={2.5} strokeLinecap="round" className="m-steam" />
      <path d={`M ${x - 17} ${y - 4} Q ${x - 15} ${y + 13}, ${x} ${y + 13} Q ${x + 15} ${y + 13}, ${x + 17} ${y - 4} Z`} fill="#F28B65" stroke="#C25432" strokeWidth={2.2} strokeLinejoin="round" />
      <ellipse cx={x} cy={y - 4} rx={17} ry={4.5} fill="#7E5BB8" stroke="#C25432" strokeWidth={2} />
      <circle cx={x - 5} cy={y - 5} r={1.8} fill="#B9F0C2" />
      <circle cx={x + 6} cy={y - 4} r={1.4} fill="#F9C63D" />
    </g>
  );
}

const experimentalist: CharacterSpec = {
  body: 'M 60 200 C 40 168, 46 112, 96 92 C 140 74, 192 98, 196 146 C 200 190, 168 212, 120 212 C 92 212, 70 210, 60 200 Z',
  behind: () => (
    <g>
      <path d="M 116 92 C 114 80, 110 72, 104 62" fill="none" stroke="#3F7D48" strokeWidth={5} strokeLinecap="round" />
      <path d="M 104 62 C 88 62, 80 50, 82 40 C 96 40, 106 50, 104 62 Z" fill="#5FA567" stroke="#3F7D48" strokeWidth={3} strokeLinejoin="round" />
      <path d="M 108 72 C 116 60, 132 58, 138 64 C 130 76, 116 78, 108 72 Z" fill="#7CC285" stroke="#3F7D48" strokeWidth={3} strokeLinejoin="round" />
    </g>
  ),
  face: { cx: 128, cy: 146, rx: 50, ry: 38, rot: -6 },
  shine: { cx: 82, cy: 128, rx: 9, ry: 15, rot: 25 },
  eyes: { l: [110, 140], r: [146, 137], size: [0.9, 1.25] },
  mouth: [130, 161],
  cheeks: { l: [96, 156], r: [162, 152] },
  shoulders: { l: [60, 158], r: [188, 150] },
  armLen: 30,
  feet: [98, 150],
  marks: { mark: [44, 74], thought: [44, 60] },
  prop: ({ hands, pose }) => ({
    front: (
      <g>
        <g transform={`translate(${hands.r[0]} ${hands.r[1]}) scale(1.25)`}>
          <TastingSpoon at={[0, 0]} />
        </g>
        {pose === 'main' && (
          <g transform={`translate(${hands.l[0] + 4} ${hands.l[1] + 4}) scale(1.15)`}>
            <MysteryBowl at={[0, 0]} />
          </g>
        )}
      </g>
    ),
  }),
  poses: {
    // Leaning in to inspect a tasting spoon of something brand new
    main: { armL: { a: 152 }, armR: { a: -62 }, eyes: ['dot', 'wide'], look: [2, -2], mouth: 'o', brows: 'quirk', prop: true, tilt: 4 },
    happy: { armL: { a: 145 }, armR: { a: -70 }, eyes: 'happy', mouth: 'grin', prop: true, tilt: 2 },
    curious: { armL: { a: 150 }, armR: { a: 30 }, eyes: ['dot', 'wide'], look: [-2, -2], mouth: 'o', brows: 'quirk', extras: ['exclaim'], tilt: -3 },
    thinking: { armL: { a: 120 }, armR: { a: -100, len: 44 }, eyes: 'dot', look: [-2, -3], mouth: 'wavy', extras: ['thought'] },
    celebrate: { ...CELEBRATE_ARMS, eyes: 'happy', mouth: 'grin', extras: ['confetti'] },
  },
};

export const CHARACTERS: Record<PersonalityId, CharacterSpec> = {
  optimist,
  foodCollector,
  copycat,
  overestimator,
  experimentalist,
};
