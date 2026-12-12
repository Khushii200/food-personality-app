import './FoodConfetti.css';

/**
 * Lightweight floating food doodles (pure inline SVG, no images).
 * Decorative only: hidden from assistive tech, frozen with reduced motion.
 */
const ITEMS: { k: 'pea' | 'roti' | 'chilli' | 'grain' | 'drop' | 'leaf'; x: string; y: string; s: number; d: number; r: number }[] = [
  { k: 'roti', x: '6%', y: '9%', s: 34, d: 0, r: -12 },
  { k: 'pea', x: '88%', y: '7%', s: 18, d: 1.2, r: 0 },
  { k: 'chilli', x: '90%', y: '30%', s: 30, d: 0.6, r: 20 },
  { k: 'grain', x: '4%', y: '36%', s: 20, d: 1.8, r: 40 },
  { k: 'leaf', x: '82%', y: '52%', s: 24, d: 2.2, r: -30 },
  { k: 'drop', x: '8%', y: '62%', s: 20, d: 0.9, r: 0 },
  { k: 'pea', x: '94%', y: '76%', s: 14, d: 1.5, r: 0 },
  { k: 'grain', x: '12%', y: '88%', s: 18, d: 2.6, r: -20 },
];

function Doodle({ k }: { k: (typeof ITEMS)[number]['k'] }) {
  switch (k) {
    case 'pea':
      return <circle cx="12" cy="12" r="9" fill="#83B98A" stroke="#3F7D48" strokeWidth="2.5" />;
    case 'roti':
      return (
        <g>
          <circle cx="12" cy="12" r="10" fill="#E8B872" stroke="#C48E45" strokeWidth="2" />
          <circle cx="8" cy="9" r="1.6" fill="#C48E45" />
          <circle cx="15" cy="14" r="1.8" fill="#C48E45" />
          <circle cx="13" cy="7" r="1.1" fill="#C48E45" />
        </g>
      );
    case 'chilli':
      return (
        <g>
          <path d="M5 6c2 9 8 14 15 12-6-2-10-7-11-13z" fill="#F28B65" stroke="#C25432" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 5c-1-2-3-3-5-3" fill="none" stroke="#3F7D48" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'grain':
      return <ellipse cx="12" cy="12" rx="9" ry="4.5" fill="#FFFDF7" stroke="#D8CCB8" strokeWidth="2.2" />;
    case 'drop':
      return <path d="M12 3c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z" fill="#F9C63D" stroke="#B9850B" strokeWidth="2" />;
    case 'leaf':
      return <path d="M4 20C4 9 11 4 21 4c0 10-6 16-17 16zM4 20l9-9" fill="#B4DDB8" stroke="#3F7D48" strokeWidth="2" strokeLinecap="round" />;
  }
}

export function FoodConfetti() {
  return (
    <div className="food-confetti" aria-hidden="true">
      {ITEMS.map((it, i) => (
        <span
          key={i}
          className="food-confetti__item"
          style={{ left: it.x, top: it.y, width: it.s, height: it.s, animationDelay: `${it.d}s`, ['--r' as string]: `${it.r}deg` }}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%">
            <Doodle k={it.k} />
          </svg>
        </span>
      ))}
    </div>
  );
}
