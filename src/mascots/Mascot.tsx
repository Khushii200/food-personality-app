import { useId } from 'react';
import { PERSONALITIES, type PersonalityId } from '../quiz/personalities';
import { CHARACTERS, type CharacterSpec, type Pose } from './characters';
import {
  Arm,
  CREAM,
  Cheeks,
  Confetti,
  Eye,
  Feet,
  INK,
  Mark,
  Mouth,
  Sparkle,
  SweatDrop,
  ThoughtBubble,
  handPos,
  type Palette,
} from './parts';
import './mascot.css';

export type MascotMotion = 'none' | 'bob' | 'pop' | 'celebrate' | 'wiggle';

interface MascotProps {
  id: PersonalityId;
  pose?: Pose;
  motion?: MascotMotion;
  className?: string;
  /** Accessible label; pass `decorative` to hide from screen readers instead */
  label?: string;
  decorative?: boolean;
  /** stagger animations when several mascots are on screen */
  delay?: number;
}

const POSE_LABEL: Record<Pose, string> = {
  main: '',
  happy: ', looking happy',
  curious: ', looking curious',
  thinking: ', thinking',
  celebrate: ', celebrating',
};

/** Draws one character (body, face, limbs, prop) in a given pose. */
function Figure({ spec, pose, pal, uid, withExtras }: { spec: CharacterSpec; pose: Pose; pal: Palette; uid: string; withExtras: boolean }) {
  const p = spec.poses[pose];
  const hands = { l: handPos(spec.shoulders.l, p.armL, spec.armLen), r: handPos(spec.shoulders.r, p.armR, spec.armLen) };
  const prop = p.prop && spec.prop ? spec.prop({ pose, hands, pal }) : {};
  const [eyeL, eyeR] = Array.isArray(p.eyes) ? p.eyes : [p.eyes, p.eyes];
  const [sizeL, sizeR] = spec.eyes.size ?? [1, 1];
  const look = p.look ?? [0, 0];
  const { l: el, r: er } = spec.eyes;
  const extras = withExtras ? p.extras ?? [] : [];

  const arm = (side: 'l' | 'r') => <Arm key={side} side={side} from={spec.shoulders[side]} to={hands[side]} pal={pal} />;
  const backArms = (['l', 'r'] as const).filter((s) => !(s === 'l' ? p.armL : p.armR).front);
  const frontArms = (['l', 'r'] as const).filter((s) => (s === 'l' ? p.armL : p.armR).front);

  return (
    <g transform={p.tilt ? `rotate(${p.tilt} 120 212)` : undefined}>
      {prop.behind}
      {backArms.map(arm)}
      <Feet xs={spec.feet} y={213} pal={pal} />
      {spec.behind?.(pal)}

      {/* body */}
      <path d={spec.body} fill={`url(#${uid}-g)`} stroke={pal.deep} strokeWidth={4} strokeLinejoin="round" />
      <g clipPath={`url(#${uid}-c)`}>
        <ellipse cx={120} cy={222} rx={110} ry={34} fill={pal.deep} opacity={0.16} />
      </g>
      <ellipse
        cx={spec.shine.cx}
        cy={spec.shine.cy}
        rx={spec.shine.rx}
        ry={spec.shine.ry}
        fill="#fff"
        opacity={0.5}
        transform={`rotate(${spec.shine.rot} ${spec.shine.cx} ${spec.shine.cy})`}
      />
      {spec.over?.(pal)}

      {/* face */}
      <ellipse
        cx={spec.face.cx}
        cy={spec.face.cy}
        rx={spec.face.rx}
        ry={spec.face.ry}
        fill={CREAM}
        transform={spec.face.rot ? `rotate(${spec.face.rot} ${spec.face.cx} ${spec.face.cy})` : undefined}
      />
      <Cheeks l={spec.cheeks.l} r={spec.cheeks.r} />
      <g className="m-eyes">
        <Eye at={el} kind={eyeL} size={sizeL} look={look} />
        <Eye at={er} kind={eyeR} size={sizeR} look={look} />
      </g>
      {p.brows === 'worried' && (
        <g stroke={INK} strokeWidth={3} strokeLinecap="round">
          <path d={`M ${el[0] - 8} ${el[1] - 11} L ${el[0] + 5} ${el[1] - 16}`} />
          <path d={`M ${er[0] - 5} ${er[1] - 16} L ${er[0] + 8} ${er[1] - 11}`} />
        </g>
      )}
      {p.brows === 'raised' && (
        <g stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none">
          <path d={`M ${el[0] - 6} ${el[1] - 13} Q ${el[0]} ${el[1] - 18} ${el[0] + 6} ${el[1] - 13}`} />
          <path d={`M ${er[0] - 6} ${er[1] - 15} Q ${er[0]} ${er[1] - 21} ${er[0] + 6} ${er[1] - 15}`} />
        </g>
      )}
      {p.brows === 'quirk' && (
        <path d={`M ${er[0] - 8} ${er[1] - 15} Q ${er[0]} ${er[1] - 23} ${er[0] + 8} ${er[1] - 16}`} stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
      )}
      <Mouth at={spec.mouth} kind={p.mouth} />

      {prop.front}
      {frontArms.map(arm)}
      {prop.top}

      {extras.includes('sweat') && spec.marks.sweat && <SweatDrop at={spec.marks.sweat} />}
      {extras.includes('question') && <Mark at={spec.marks.mark} char="?" pal={pal} />}
      {extras.includes('exclaim') && <Mark at={spec.marks.mark} char="!" pal={pal} />}
      {extras.includes('thought') && <ThoughtBubble at={spec.marks.thought} pal={pal} />}
      {extras.includes('sparkles') && (
        <g>
          <Sparkle x={24} y={70} s={8} fill={pal.base} />
          <Sparkle x={42} y={44} s={5} fill={pal.deep} />
        </g>
      )}
    </g>
  );
}

export function Mascot({ id, pose = 'main', motion = 'none', className = '', label, decorative, delay = 0 }: MascotProps) {
  const spec = CHARACTERS[id];
  const personality = PERSONALITIES[id];
  const pal = personality.color;
  const uid = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = spec.poses[pose];
  const showFloaters = !!spec.floaters && !!p.prop;
  const twinPal: Palette = { base: pal.light, deep: pal.base, light: pal.soft, soft: pal.soft };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 240"
      className={`mascot mascot--${motion} mascot--${id} ${className}`}
      style={{ ['--m-delay' as string]: `${delay}s` }}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : label ?? `${personality.name} mascot${POSE_LABEL[pose]}`}
      focusable="false"
    >
      <defs>
        <radialGradient id={`${uid}-g`} cx="36%" cy="28%" r="78%">
          <stop offset="0%" stopColor={pal.light} />
          <stop offset="58%" stopColor={pal.base} />
          <stop offset="100%" stopColor={pal.base} />
        </radialGradient>
        <radialGradient id={`${uid}-t-g`} cx="36%" cy="28%" r="78%">
          <stop offset="0%" stopColor={twinPal.light} />
          <stop offset="70%" stopColor={twinPal.base} />
        </radialGradient>
        <clipPath id={`${uid}-c`}>
          <path d={spec.body} />
        </clipPath>
        <clipPath id={`${uid}-t-c`}>
          <path d={spec.body} />
        </clipPath>
      </defs>

      <ellipse className="m-shadow" cx={120} cy={224} rx={spec.layout ? 74 : 64} ry={7} fill="#49352B" opacity={0.13} />

      <g className="m-figure">
        {p.extras?.includes('confetti') && <Confetti pal={pal} />}
        {showFloaters && spec.floaters!(pal)}
        {spec.layout ? (
          <>
            <g transform={spec.layout.twin}>
              <g className="m-twin">
                <Figure spec={spec} pose={pose} pal={twinPal} uid={`${uid}-t`} withExtras={false} />
              </g>
            </g>
            <g transform={spec.layout.main}>
              <Figure spec={spec} pose={pose} pal={pal} uid={uid} withExtras />
            </g>
          </>
        ) : (
          <Figure spec={spec} pose={pose} pal={pal} uid={uid} withExtras />
        )}
      </g>
    </svg>
  );
}

export type { Pose };
