import type { CSSProperties, ReactNode } from 'react';
import { polygon, rule } from './pen.js';

interface CurtainProps {
  x: number;
  y: number;
  width: number;
  height: number;
  light: string;
  fold: string;
  /** When the power returns, the windows light up in this order. */
  turn: number;
  /** What the window says when you ask who lives there. */
  answer: string;
  children: ReactNode;
}

/**
 * Someone else's flat. The lamp behind the curtain throws a shadow on it, and a shadow is
 * all that a visitor ever gets to see.
 */
export function Curtain({
  x,
  y,
  width,
  height,
  light,
  fold,
  turn,
  answer,
  children,
}: CurtainProps) {
  const half = width / 2;
  const hem = height - 12;
  const folds = Math.round(half / 21);
  const step = half / folds;

  const cloth = (left: number) => (
    <>
      <path
        fill={light}
        d={`M${left} 0H${left + half}V${hem}${Array.from(
          { length: folds },
          () => `q${-step / 2} 11 ${-step} 0`,
        ).join('')}Z`}
      />
      <path
        fill={fold}
        d={Array.from({ length: folds }, (_, index) => {
          const at = left + index * step + step * 0.62;
          return `M${at} 8C${at + 5} ${height * 0.35} ${at - 4} ${height * 0.7} ${at + 1} ${hem + 5}h${step * 0.3}C${at + step * 0.3 + 3} ${height * 0.66} ${at + step * 0.42} ${height * 0.3} ${at + step * 0.3} 8Z`;
        }).join('')}
      />
    </>
  );

  return (
    <g
      className="neighbour"
      transform={`translate(${x} ${y})`}
      style={{ '--turn': turn } as CSSProperties}
    >
      <rect width={width} height={height} fill="#1e1633" />
      <g className="cloth left">{cloth(0)}</g>
      <g className="cloth right">{cloth(half)}</g>
      <g
        className="shadow"
        fill="#1e1633"
        stroke="#1e1633"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
      <path className="ink" d={rule([half, 4], [half, hem], 0)} />
      <rect className="unlit" width={width} height={height} />
      <path className="rod" d={rule([3, 5], [width - 3, 5], 0)} />
      <g className="answer" transform={`translate(${half} ${height / 2})`}>
        <path d="M-66-26H66V24H8L-6 44-8 24H-66Z" />
        <text y="11">{answer}</text>
      </g>
    </g>
  );
}

/** A silhouette limb: a thick round stroke without fill. */
const limb = (d: string, width: number) => <path d={d} fill="none" strokeWidth={width} />;

/** Waters a plant, reads the paper, drinks tea, and still has arms to spare. */
export function Octopus() {
  return (
    <>
      <path
        d="M84 84C70 56 78 20 114 19C150 20 160 56 146 84C150 102 142 112 115 112S80 102 84 84Z"
        strokeWidth="0"
      />
      {limb('M92 96C66 104 52 92 54 66', 10)}
      {limb('M90 104C58 126 34 118 22 92', 9)}
      {limb('M138 96C166 106 184 92 178 62', 10)}
      {limb('M98 108C92 130 70 128 64 144', 11)}
      {limb('M112 110C114 130 104 138 106 146', 11)}
      {limb('M126 110C134 128 128 136 140 146', 11)}
      {limb('M140 104C164 122 176 126 172 146', 10)}
      <path
        d="M44 42h22v20q0 8-11 8t-11-8zM66 47q11 0 9 8t-12 6"
        strokeWidth="0"
        fillRule="evenodd"
      />
      <path d="M4 62l34-6 6 34-34 6z" strokeWidth="2" />
      <path d="M168 34h26l3 26h-32zM196 42l20-12 3 5-21 18z" strokeWidth="2" />
      <path
        d="M204 146v-26M204 122c-16-4-18-18-14-24 12 4 15 12 14 24c0-14 6-24 18-24 4 12-6 22-18 24"
        strokeWidth="3"
      />
      <path d="M192 128h24l-4 19h-16z" strokeWidth="0" />
    </>
  );
}

/** Practises every evening at the same time. */
export function TubaPlayer() {
  return (
    <>
      <circle cx="86" cy="44" r="15" strokeWidth="0" />
      <path d="M72 34q14-16 30-2l-2 5q-14-7-27 2z" strokeWidth="2" />
      {limb('M84 64C78 88 82 100 84 112', 32)}
      {limb('M82 112L106 116L106 144M74 114L92 124L88 144', 13)}
      {limb('M92 72C106 92 118 88 124 78', 10)}
      {limb('M100 48C116 50 122 60 120 78C118 112 132 124 150 112C164 102 162 84 160 60', 11)}
      {limb('M128 84C146 74 154 100 138 106', 8)}
      <path
        d="M152 64C152 44 138 38 130 18C148 24 172 24 190 16C184 36 168 44 168 64Z"
        strokeWidth="2"
      />
      <path d="M56 144v-34h30v34M56 118v-40" fill="none" strokeWidth="6" />
      <path
        d="M204 42v-22l12-3v20M204 42a5 4 0 1 1-1-4M216 37a5 4 0 1 1-1-4M34 52v-19M34 52a5 4 0 1 1-1-4"
        strokeWidth="3"
      />
    </>
  );
}

/** Has been knitting the same scarf since spring. It leaves the flat through the window. */
export function Knitter() {
  return (
    <>
      <circle cx="104" cy="50" r="16" strokeWidth="0" />
      <circle cx="90" cy="38" r="9" strokeWidth="0" />
      {limb('M100 74C92 92 94 104 98 114', 34)}
      {limb('M100 112L134 112L136 144', 16)}
      {limb('M106 82C118 100 128 98 140 86', 11)}
      <path d="M132 92l26-32M158 92l-28-30" strokeWidth="3" />
      <path d="M64 146V78q0-14 12-14t12 14v34h30v34h-8v-10h-38v10z" strokeWidth="0" />
      <path d="M134 88q14-8 26 2l-4 56h-22z" strokeWidth="0" />
      <path d="M36 146a15 14 0 1 1 .1 0M50 140q8 8 22 4" strokeWidth="2" />
    </>
  );
}

/** Was told the ceilings were higher. */
export function Giraffe() {
  return (
    <>
      <path
        d="M150 112C150 92 190 88 206 100C216 108 214 128 208 134H158C150 130 148 122 150 112Z"
        strokeWidth="2"
      />
      {limb('M160 128V188M174 130V188M194 130V188M206 126V188', 8)}
      {limb('M158 108C128 92 132 50 120 34C108 18 84 20 74 34', 19)}
      <path d="M84 24C70 18 50 30 34 44C30 50 36 58 44 56C58 54 74 52 84 42Z" strokeWidth="2" />
      <path d="M80 26l-3-15M91 24l1-15" strokeWidth="4" />
      <circle cx="76" cy="10" r="4" strokeWidth="0" />
      <circle cx="92" cy="8" r="4" strokeWidth="0" />
      <path d="M96 30l18-8-6 16z" strokeWidth="1" />
      {limb('M212 106C222 118 220 130 218 140', 4)}
      <path d="M20 188v-62h56v62M14 124h68" fill="none" strokeWidth="6" />
      <path d="M36 122v-16h24v16M60 110q9 0 8 6t-9 5" strokeWidth="2" fill="none" />
      <path d="M48 98q-5-6 0-11t0-10" fill="none" strokeWidth="2.5" />
    </>
  );
}

/** Dinner was two hours ago. They have not stopped since. */
export function Dancers() {
  return (
    <>
      <circle cx="98" cy="32" r="12" strokeWidth="0" />
      <circle cx="132" cy="36" r="11" strokeWidth="0" />
      <circle cx="143" cy="28" r="7" strokeWidth="0" />
      {limb('M96 52C94 66 96 74 98 84', 22)}
      {limb('M98 84L90 112L98 136M100 84L116 108L110 136', 10)}
      <path
        d="M128 48C120 64 124 76 120 84C112 104 110 118 106 126C130 134 156 130 168 120C154 108 146 92 144 80C146 64 142 54 136 48Z"
        strokeWidth="2"
      />
      {limb('M128 126L124 136M150 126L162 134', 8)}
      {limb('M102 52C116 60 124 60 136 58', 8)}
      {limb('M92 52C74 44 66 34 54 28C76 40 104 52 124 54', 7)}
      <path d="M180 138v-34h42v34zM176 100h50v6h-50z" strokeWidth="1" />
      <path
        d="M196 102c-6-24 2-34 12-42L188 44c10-12 34-16 44-4-2 18-14 26-18 34-6 8-4 18-6 28z"
        strokeWidth="2"
      />
    </>
  );
}

/** The bath, a book, and a visitor from the sea. */
export function Bather() {
  return (
    <>
      <path d="M44 84h150c2 26-8 42-30 44H74C52 126 42 110 44 84Z" strokeWidth="3" />
      {limb('M72 126L64 138M166 126L174 138', 8)}
      <circle cx="78" cy="54" r="14" strokeWidth="0" />
      <path d="M64 48q0-18 16-18t16 14z" strokeWidth="2" />
      {limb('M88 78C100 72 106 70 112 64', 9)}
      <path d="M106 64l16-14 14 12-15 13zM122 50l2 24" strokeWidth="2" />
      {limb('M168 82C166 72 172 66 176 68', 9)}
      <path d="M140 82q2-15 18-15 4 0 5 5l8 2-7 5-3 3z" strokeWidth="1" />
      <path d="M204 138V44q0-16 14-16M212 30l12 6" fill="none" strokeWidth="5" />
      <circle cx="52" cy="76" r="8" strokeWidth="0" />
      <circle cx="104" cy="80" r="7" strokeWidth="0" />
      <circle cx="40" cy="62" r="4" strokeWidth="0" />
    </>
  );
}

/** Started with one fern. */
export function Gardener() {
  const leaf = (x: number, y: number, turn: number, size: number) => (
    <path
      key={`${x}-${y}`}
      transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}
      d="M0 0C-16-14-14-40 0-58C14-40 16-14 0 0Z"
      strokeWidth="0"
    />
  );
  return (
    <>
      {leaf(40, 100, -50, 0.9)}
      {leaf(44, 98, -12, 1.2)}
      {leaf(48, 100, 30, 1)}
      {leaf(196, 104, -32, 1)}
      {leaf(200, 100, 6, 1.4)}
      {leaf(204, 104, 48, 0.9)}
      {leaf(120, 0, 170, 0.6)}
      {leaf(134, 0, 200, 0.7)}
      {leaf(104, 2, 150, 0.6)}
      <path d="M26 100h36l-6 37H32zM182 104h38l-6 33h-26z" strokeWidth="2" />
      <circle cx="112" cy="72" r="12" strokeWidth="0" />
      <path d="M92 66q20-16 40 0l5 4H87zM102 62q10-14 20 0z" strokeWidth="1" />
      {limb('M112 92V120M106 118V137M119 118V137', 13)}
      {limb('M116 92C128 100 136 96 144 88', 8)}
      <path d="M142 78h18l3 18h-22zM162 84l18-9 2 4-18 12z" strokeWidth="1" />
    </>
  );
}

/** Where the scarf goes. Drawn outside, over the wall. */
export function Scarf({ x, y, length }: { x: number; y: number; length: number }) {
  const bands = Math.floor(length / 13);
  return (
    <g className="scarf" transform={`translate(${x} ${y})`}>
      {Array.from({ length: bands }, (_, index) => {
        const sway = (at: number) => Math.sin(at / 3.1) * 5;
        return (
          <path
            key={index}
            fill={index % 3 === 1 ? '#ffd166' : index % 3 === 2 ? '#f4f1ff' : '#e8476a'}
            d={polygon(
              [sway(index), index * 13],
              [sway(index) + 25, index * 13 + 2],
              [sway(index + 1) + 25, (index + 1) * 13 + 2],
              [sway(index + 1), (index + 1) * 13],
            )}
          />
        );
      })}
      <path
        className="ink"
        d={Array.from(
          { length: 5 },
          (_, i) => `M${Math.sin(bands / 3.1) * 5 + 2 + i * 5.3} ${bands * 13 + 2}v9`,
        ).join('')}
      />
    </g>
  );
}
