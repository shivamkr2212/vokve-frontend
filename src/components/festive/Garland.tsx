import type { ReactNode } from 'react';
import type { Festival } from '@/lib/content/schemas';
import { PALETTES } from './palettes';

/**
 * What hangs from the bottom of the header while a festive look is on: a
 * toran of marigolds for Diwali, string lights for Christmas and New Year,
 * tricolour bunting for Republic and Independence Day, lanterns for Eid, a
 * band of colour for Holi. Drawn as a row of small identical units, so it
 * fills any width; decoration only, so it is hidden from screen readers and
 * takes no clicks.
 */

const UNITS = 64;
const W = 50;
const H = 30;

/** The string every unit hangs from: a shallow dip between two pins. */
const SAG = `M0 2 Q${W / 2} 12 ${W} 2`;

function Bunting({ i, colours }: { i: number; colours: string[] }) {
  // The flag's navy is for the chakra, not for a flag of its own.
  const flags = colours.filter(colour => colour !== '#000080');
  const fill = flags[i % flags.length]!;
  return (
    <>
      <path d={SAG} fill="none" stroke="var(--ink-3)" strokeWidth="1" opacity="0.6" />
      <path d={`M${W / 2 - 11} 8.5 L${W / 2 + 11} 8.5 L${W / 2} 27 Z`} fill={fill} stroke="var(--hairline)" strokeWidth="0.75" />
      {fill === '#ffffff' ? <circle cx={W / 2} cy={14.5} r={3.2} fill="none" stroke="#000080" strokeWidth="0.9" /> : null}
    </>
  );
}

function Lights({ i, colours }: { i: number; colours: string[] }) {
  const fill = colours[i % colours.length]!;
  return (
    <>
      <path d={SAG} fill="none" stroke="var(--ink-3)" strokeWidth="1" opacity="0.7" />
      <rect x={W / 2 - 2} y={8} width={4} height={4} rx={1} fill="var(--ink-3)" />
      <ellipse cx={W / 2} cy={17} rx={4.2} ry={6} fill={fill} className={i % 2 === 0 ? 'garland-twinkle' : 'garland-twinkle garland-twinkle-late'} />
    </>
  );
}

function Toran({ i }: { i: number }) {
  // Marigold, leaf, marigold, leaf… with the marigolds alternating orange and yellow.
  const flower = i % 2 === 0;
  const petal = i % 4 === 0 ? '#ea580c' : '#f59e0b';
  return (
    <>
      <path d={SAG} fill="none" stroke="#9f1239" strokeWidth="1.2" opacity="0.8" />
      {flower ? (
        <>
          <circle cx={W / 2} cy={14} r={7} fill={petal} />
          <circle cx={W / 2} cy={14} r={4.4} fill="#fbbf24" opacity="0.9" />
          <circle cx={W / 2} cy={14} r={1.8} fill="#9a3412" />
          <circle cx={W / 2} cy={24.5} r={3.2} fill={petal} />
        </>
      ) : (
        <path d={`M${W / 2} 8 C${W / 2 + 7} 14 ${W / 2 + 5} 22 ${W / 2} 28 C${W / 2 - 5} 22 ${W / 2 - 7} 14 ${W / 2} 8 Z`} fill="#3f7d2c" />
      )}
    </>
  );
}

function Lanterns({ i }: { i: number }) {
  const long = i % 3 === 1;
  const drop = long ? 11 : 5;
  if (i % 2 === 1) {
    // A small star between the lanterns.
    return (
      <>
        <path d={SAG} fill="none" stroke="#c99a2e" strokeWidth="1" opacity="0.8" />
        <path
          d={`M${W / 2} 12 l1.6 3.6 3.9.4-2.9 2.6.9 3.8-3.5-2-3.5 2 .9-3.8-2.9-2.6 3.9-.4z`}
          fill="#c99a2e"
          className="garland-twinkle"
        />
      </>
    );
  }
  return (
    <>
      <path d={SAG} fill="none" stroke="#c99a2e" strokeWidth="1" opacity="0.8" />
      <line x1={W / 2} y1={7} x2={W / 2} y2={7 + drop} stroke="#c99a2e" strokeWidth="0.9" />
      <path
        d={`M${W / 2 - 3} ${7 + drop} h6 l2.5 4 v6 l-2.5 3 h-6 l-2.5-3 v-6 z`}
        fill="#0f7a5c"
        stroke="#c99a2e"
        strokeWidth="0.9"
      />
      <rect x={W / 2 - 1.6} y={11 + drop} width={3.2} height={5} rx={1.2} fill="#fbbf24" className="garland-twinkle" />
    </>
  );
}

function Colour({ i, colours }: { i: number; colours: string[] }) {
  // Gulal thrown along the top edge, with a drop running down here and there.
  const a = colours[i % colours.length]!;
  const b = colours[(i + 2) % colours.length]!;
  const drip = i % 3 === 0;
  return (
    <>
      <circle cx={8} cy={2} r={8} fill={a} opacity="0.55" />
      <circle cx={27} cy={0} r={10} fill={b} opacity="0.5" />
      <circle cx={45} cy={3} r={7} fill={a} opacity="0.45" />
      {drip ? <path d={`M19 6 q3 9 0 16 q-3 -7 0 -16z`} fill={b} opacity="0.6" /> : null}
    </>
  );
}

const UNIT: Record<Festival, (props: { i: number; colours: string[] }) => ReactNode> = {
  newyear: Lights,
  christmas: Lights,
  republic: Bunting,
  independence: Bunting,
  celebration: Bunting,
  diwali: Toran,
  eid: Lanterns,
  holi: Colour,
};

export function Garland({ festival }: { festival: Festival }) {
  const Unit = UNIT[festival];
  const colours = PALETTES[festival].colours;
  return (
    <div className="garland" aria-hidden="true">
      {Array.from({ length: UNITS }, (_, i) => (
        <svg key={i} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0" style={{ ['--i' as string]: i % 7 }}>
          <Unit i={i} colours={colours} />
        </svg>
      ))}
    </div>
  );
}

/** The small mark beside the festive greeting. */
export function FestiveGlyph({ festival, className }: { festival: Festival; className?: string }) {
  const { colours, accent } = PALETTES[festival];
  const common = { viewBox: '0 0 24 24', className, 'aria-hidden': true } as const;
  switch (festival) {
    case 'diwali':
      return (
        <svg {...common}>
          <path d="M12 3c1.8 2.3 2.4 4 1.6 5.4-.5.9-1.4 1.3-1.6 1.3s-1.1-.4-1.6-1.3C9.6 7 10.2 5.3 12 3z" fill="#f59e0b" />
          <path d="M3 13h18c-.6 4-4.2 7-9 7s-8.4-3-9-7z" fill={accent} />
          <path d="M6 13c1.5-1.4 3.6-2 6-2s4.5.6 6 2" fill="none" stroke="#9f1239" strokeWidth="1.2" />
        </svg>
      );
    case 'eid':
      return (
        <svg {...common}>
          <path d="M15.5 3.5A8.5 8.5 0 1 0 20.5 17 7 7 0 0 1 15.5 3.5z" fill={accent} />
          <path d="M18 5l.8 1.8 1.9.2-1.4 1.3.4 1.9-1.7-1-1.7 1 .4-1.9-1.4-1.3 1.9-.2z" fill="#c99a2e" />
        </svg>
      );
    case 'republic':
    case 'independence':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="4.7" fill="#ff9933" />
          <rect x="3" y="9.7" width="18" height="4.6" fill="#ffffff" stroke="var(--hairline)" strokeWidth="0.5" />
          <rect x="3" y="14.3" width="18" height="4.7" fill="#138808" />
          <circle cx="12" cy="12" r="1.7" fill="none" stroke="#000080" strokeWidth="0.8" />
        </svg>
      );
    case 'holi':
      return (
        <svg {...common}>
          <circle cx="8.5" cy="9" r="5" fill={colours[0]} opacity="0.85" />
          <circle cx="15.5" cy="9" r="5" fill={colours[1]} opacity="0.85" />
          <circle cx="12" cy="15" r="5" fill={colours[3]} opacity="0.85" />
        </svg>
      );
    case 'christmas':
      return (
        <svg {...common}>
          <path d="M12 2l1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 8.2 9.5 9.6l.6-2.8L8 4.9l2.8-.3z" fill="#d4a017" />
          <path d="M12 8l6 9H6z" fill="#146b3a" />
          <path d="M12 12l7.5 9h-15z" fill="#146b3a" />
          <rect x="11" y="20.5" width="2" height="2" fill="#8a5a2b" />
        </svg>
      );
    default:
      // New Year and celebrations: a burst.
      return (
        <svg {...common}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
            <line
              key={angle}
              x1="12"
              y1="12"
              x2={12 + 9 * Math.cos((angle * Math.PI) / 180)}
              y2={12 + 9 * Math.sin((angle * Math.PI) / 180)}
              stroke={colours[i % colours.length]}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray="2.5 2.5"
            />
          ))}
          <circle cx="12" cy="12" r="2" fill={accent} />
        </svg>
      );
  }
}
