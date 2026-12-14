import type { ReactNode } from 'react';
import type { Words } from '../words.js';
import {
  Bather,
  Curtain,
  Dancers,
  Gardener,
  Giraffe,
  Knitter,
  Octopus,
  Scarf,
  TubaPlayer,
} from './Neighbours.js';
import { polygon, rule, ruleBox, type Point } from './pen.js';
import { Sign, signWidth } from './Sign.js';

/** Every room is drawn towards this point, as if you stood across the street. */
const eye: Point = [460, 640];
const depth = 0.14;
const back = ([x, y]: Point): Point => [x + (eye[0] - x) * depth, y + (eye[1] - y) * depth];

const columns = [92, 341, 590];
const roomWidth = 237;
const floors = { top: 308, yours: 482, low: 701, lobby: 865 };

interface RoomProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Wall at the back, wall facing the light, wall in shade, floor, ceiling. */
  paint: [string, string, string, string, string];
  children?: ReactNode;
}

function Room({ x, y, width, height, paint, children }: RoomProps) {
  const corners: Point[] = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ];
  const [a, b, c, d] = corners as [Point, Point, Point, Point];
  const [a2, b2, c2, d2] = corners.map(back) as [Point, Point, Point, Point];
  return (
    <g>
      <path fill={paint[4]} d={polygon(a, b, b2, a2)} />
      <path fill={paint[2]} d={polygon(a, a2, d2, d)} />
      <path fill={paint[1]} d={polygon(b, b2, c2, c)} />
      <path fill={paint[3]} d={polygon(d, d2, c2, c)} />
      <path fill={paint[0]} d={polygon(a2, b2, c2, d2)} />
      <path
        className="ink thin"
        d={[rule(a, a2, 0), rule(b, b2, 0), rule(c, c2, 0), rule(d, d2, 0)].join('')}
      />
      <path className="ink thin" d={ruleBox(a2[0], a2[1], b2[0] - a2[0], d2[1] - a2[1], 0)} />
      {children}
    </g>
  );
}

function YourFlat() {
  return (
    <g className="your-flat" id="your-flat">
      <Room
        x={92}
        y={floors.yours}
        width={486}
        height={205}
        paint={['#2f8f8b', '#3aa39d', '#20706f', '#c9824e', '#25817d']}
      >
        <path
          className="ink thin"
          d="M118 682L176 660M196 682L236 660M280 684L300 660M364 684L362 660M446 684L424 660M524 684L486 660"
        />
        <path fill="#f4f1ff" d="M232 528h196v104H232z" />
        <path fill="#34507f" d="M236 532h45v96h-45z" />
        <path fill="#b04a2b" d="M284 532h45v96h-45z" />
        <path fill="#6f4684" d="M332 532h45v96h-45z" />
        <path fill="#2a6f58" d="M380 532h44v96h-44z" />
        <g className="pinned" fill="#fff">
          <path d="M241 541h35v11h-35zM241 556h35v14h-35zM241 574h35v11h-35z" />
          <path d="M289 541h35v14h-35zM289 559h35v11h-35z" />
          <path d="M337 541h35v11h-35z" />
          <path d="M385 541h34v14h-34zM385 559h34v11h-34z" />
        </g>
        <path className="ink" d={ruleBox(232, 528, 196, 104, 2)} />

        <path fill="#7a3d4f" d="M158 548h50v112h-50z" />
        <path
          fill="#934b60"
          d="M164 555h17v40h-17zM186 555h17v40h-17zM164 602h17v48h-17zM186 602h17v48h-17z"
        />
        <path className="ink" d={ruleBox(158, 548, 50, 112, 1)} />
        <circle
          id="lock"
          cx="200"
          cy="612"
          r="4.5"
          fill="#ffd166"
          stroke="#1e1633"
          strokeWidth="2"
        />

        <path
          fill="#e8476a"
          d="M446 612q0-16 16-16h34q16 0 16 16v22h8q8 0 8 8v24H438v-24q0-8 8-8z"
        />
        <path fill="#c12f55" d="M446 634h66v16h-66zM512 634h8q8 0 8 8v24h-16z" />
        <path
          className="ink"
          d="M446 612q0-16 16-16h34q16 0 16 16v22h8q8 0 8 8v24H438v-24q0-8 8-8zM446 634h66M446 650h66"
        />
        <path fill="#c79a64" d="M108 640h46v38h-46zM116 612h34v28h-34z" />
        <path fill="#a67a47" d="M138 640h16v38h-16zM138 612h12v28h-12z" />
        <path className="ink" d="M108 640h46v38h-46zM116 612h34v28h-34zM108 650h30M116 620h22" />

        <path className="ink" d="M330 482v18" />
        <path fill="#ffd166" stroke="#1e1633" strokeWidth="3" d="M312 514q2-15 18-15t18 15z" />
        <path className="lamp-light" fill="#ffe29a" d="M312 515h36l92 146H218z" />
      </Room>
      <path className="dark" fill="#1e1633" d="M92 482h486v205H92z" />
    </g>
  );
}

function Lobby() {
  const [x, y] = [92, floors.lobby];
  return (
    <Room
      x={x}
      y={y}
      width={735}
      height={180}
      paint={['#f6b94c', '#f9c867', '#d9933a', '#8f5a5e', '#e0a03e']}
    >
      <path fill="#b8732f" d="M150 1018v-22h30v-22h30v-22h30v-22h30v-22h30v-18h26v128z" />
      <path
        fill="#95591f"
        d="M150 996h30v22h-30zM180 974h30v44h-30zM210 952h30v66h-30zM240 930h30v88h-30zM270 908h30v110h-30zM300 890h26v128h-26z"
        opacity="0.45"
      />
      <path
        className="ink"
        d="M150 1018v-22h30v-22h30v-22h30v-22h30v-22h30v-18h26M146 950L300 846M166 996v-58M226 952v-56M286 908v-58"
      />

      <path fill="#1f5f74" d="M380 1036V930q0-46 58-46t58 46v106z" />
      <path
        fill="#8fd0d6"
        d="M392 1030v-92h42v92zM442 1030v-92h42v92zM394 928q6-32 40-32v32zM442 928v-32q34 0 40 32z"
      />
      <path fill="#c4ecec" d="M392 988l42-42v-8h-42zM442 988l42-42v-8h-42z" />
      <path
        className="ink"
        d="M380 1036V930q0-46 58-46t58 46v106M438 884v152M380 934h116M428 990v14M448 990v14"
      />

      <path fill="#a9434a" d="M540 892h168v84H540z" />
      {Array.from({ length: 12 }, (_, index) => {
        const [left, top] = [545 + (index % 4) * 40.5, 897 + Math.floor(index / 4) * 26];
        return (
          <g key={index}>
            <path fill={index === 6 ? '#ffd166' : '#d8664f'} d={`M${left} ${top}h37v22h-37z`} />
            <path className="ink thin" d={`M${left} ${top}h37v22h-37zM${left + 9} ${top + 8}h19`} />
          </g>
        );
      })}
      <path fill="#f4f1ff" stroke="#1e1633" strokeWidth="2" d="M630 922l24-13 12 9-22 14z" />

      <path
        fill="#1e1633"
        d="M734 1034c-4-26 2-44 14-50-4-12 2-18 8-14l8 7 10-1 8-7c6-3 10 4 6 14 10 10 8 30 6 51q12-2 14-20 2-12 10-10 4 4-2 18-8 16-22 16z"
      />
      <path fill="#ffd166" d="M757 985l7 4-7 2zM779 985l-7 4 7 2z" />
    </Room>
  );
}

function Roof() {
  const scale = 0.7;
  const left = 460 - (signWidth * scale) / 2;
  const posts = [120, 230, 345, 460, 575, 690, 800];
  return (
    <g>
      <path fill="#7e3440" d="M716 290v-60h52v60z" />
      <path fill="#5f2535" d="M748 290v-60h20v60z" />
      <path className="ink" d="M716 290v-60h52v60M710 230h64v-9h-64z" />
      <path className="ink scaffold" d={posts.map((x) => rule([x, 234], [x, 292], 0)).join('')} />
      <path
        className="ink scaffold thin"
        d={posts
          .slice(1)
          .map((x, i) => rule([posts[i]!, 290], [x, 238], 0))
          .join('')}
      />
      <path className="ink scaffold" d={rule([92, 238], [828, 238], 6)} />
      <g transform={`translate(${left} 226) scale(${scale})`}>
        <Sign />
      </g>
    </g>
  );
}

function Walls() {
  const slabs = [468, 687, 851];
  const bricks: Point[] = [
    [74, 340],
    [78, 352],
    [74, 452],
    [79, 560],
    [74, 572],
    [76, 640],
    [78, 760],
    [74, 772],
    [78, 930],
    [74, 1000],
    [833, 330],
    [838, 342],
    [832, 420],
    [836, 520],
    [833, 532],
    [838, 660],
    [832, 740],
    [836, 752],
    [833, 900],
    [838, 1010],
  ];
  return (
    <g>
      <path fill="#a9434a" d="M850 290L950 330V1040L850 1065z" />
      <path
        fill="#8d343f"
        d="M850 290L950 330V346L850 308zM850 468l100 22v10l-100-18zM850 687l100 8v9l-100-3zM850 851l100-6v9l-100 11z"
      />
      <path className="ink" d="M850 290L950 330V1040L850 1065M950 330" />
      {[
        [880, 356, '#ffc857'],
        [880, 540, '#7fd3c4'],
        [880, 728, '#b9a7ff'],
        [880, 900, '#ff9f5a'],
      ].map(([x, y, light]) => (
        <g key={y}>
          <path
            fill={light as string}
            d={`M${x} ${y}l40 ${12 - ((y as number) - 356) / 34}v72l-40 ${-6 + ((y as number) - 356) / 60}z`}
          />
          <path
            className="ink"
            d={`M${x} ${y}l40 ${12 - ((y as number) - 356) / 34}v72l-40 ${-6 + ((y as number) - 356) / 60}zM${(x as number) + 20} ${(y as number) + 5}v68`}
          />
        </g>
      ))}

      <path
        fillRule="evenodd"
        fill="#d8664f"
        d={`M70 290H850V1065H70z${[
          ...columns.map((x) => `M${x} ${floors.top}v160h${roomWidth}v-160z`),
          `M92 ${floors.yours}v205h486v-205z`,
          `M590 ${floors.yours}v205h${roomWidth}v-205z`,
          ...columns.map((x) => `M${x} ${floors.low}v150h${roomWidth}v-150z`),
          `M92 ${floors.lobby}v180h735v-180z`,
        ].join('')}`}
      />
      <path fill="#1e1633" d="M62 286H858V302H62z" />
      <path fill="#b04a3f" d={slabs.map((y) => `M92 ${y + 8}h735v6H92z`).join('')} />
      <path
        className="ink thin"
        d={bricks.map(([x, y]) => `M${x} ${y}h10M${x + 4} ${y + 7}h8`).join('')}
      />
      <path
        className="ink thin"
        d={slabs
          .map((y) =>
            Array.from({ length: 30 }, (_, i) => `M${104 + i * 24.6} ${y + 12}l7-10`).join(''),
          )
          .join('')}
      />

      <path
        className="ink"
        d={[
          ruleBox(70, 290, 780, 775, 8),
          ...columns.map((x) => ruleBox(x, floors.top, roomWidth, 160, 3)),
          ruleBox(92, floors.yours, 486, 205, 3),
          ruleBox(590, floors.yours, roomWidth, 205, 3),
          ...columns.map((x) => ruleBox(x, floors.low, roomWidth, 150, 3)),
          ruleBox(92, floors.lobby, 735, 180, 3),
        ].join('')}
      />
    </g>
  );
}

/** What stands on the street in front of the house. */
function Pavement() {
  return (
    <g>
      <path fill="#b9b3d9" d="M372 1065h132v14H372zM356 1079h164v14H356z" />
      <path fill="#8f87b8" d="M504 1065h-40v14h40zM520 1079h-40v14h40z" />
      <path className="ink" d="M372 1065h132v14H372zM356 1079h164v14H356z" />

      <path
        fill="#1d6b5d"
        d="M84 1094c-16-20-6-44 14-46 4-22 40-26 50-8 20-10 42 4 40 24 20 2 22 24 12 30z"
      />
      <path
        fill="#2f8f77"
        d="M96 1052c8-18 34-22 46-8 16-8 34 0 38 14-18-8-30-2-36 6-14-12-36-14-48-12z"
      />
      <path
        className="ink"
        d="M84 1094c-16-20-6-44 14-46 4-22 40-26 50-8 20-10 42 4 40 24 20 2 22 24 12 30M120 1062l10 8M150 1074l12-8M104 1080l8-6"
      />

      <g fill="none" stroke="#1e1633" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="610" cy="1072" r="27" />
        <circle cx="702" cy="1072" r="27" />
        <path
          strokeWidth="1.5"
          d="M610 1045v54M583 1072h54M591 1053l38 38M629 1053l-38 38M702 1045v54M675 1072h54M683 1053l38 38M721 1053l-38 38"
        />
      </g>
      <path
        fill="none"
        stroke="#e8476a"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M610 1072l24-46h52l-32 46zM634 1026l20 46M702 1072l-20-58"
      />
      <path
        fill="none"
        stroke="#1e1633"
        strokeWidth="5"
        strokeLinecap="round"
        d="M682 1014q-2-12 14-12M624 1020h20M634 1026v-6"
      />
      <path fill="#c9824e" stroke="#1e1633" strokeWidth="3" d="M698 1010h34l-5 24h-25z" />
      <path className="ink thin" d="M700 1018h30M702 1026h27M709 1010v24M721 1010v24" />

      <path
        fill="#1e1633"
        d="M900 1094V800h10v294zM888 1094q2-22 17-22t17 22zM872 800q4-30 33-30t33 30z"
      />
      <path fill="#ffe29a" d="M880 800h50l-6 24h-38z" />
      <path fill="#ffc94d" d="M905 800h25l-6 24h-19z" />
      <path className="ink" d="M880 800h50l-6 24h-38zM905 770v-14" />
    </g>
  );
}

interface BuildingProps {
  /** The lamp in your flat. */
  lit: boolean;
  words: Pick<Words, 'building' | 'zeroRows'>;
}

export function Building({ lit, words }: BuildingProps) {
  return (
    <svg
      className="building"
      viewBox="20 92 970 1050"
      data-lit={lit}
      role="img"
      aria-label={words.building}
    >
      <Roof />
      <YourFlat />
      <Lobby />
      <Curtain
        turn={1}
        answer={words.zeroRows}
        x={columns[0]!}
        y={floors.top}
        width={roomWidth}
        height={160}
        light="#ffc857"
        fold="#f0a838"
      >
        <Octopus />
      </Curtain>
      <Curtain
        turn={2}
        answer={words.zeroRows}
        x={columns[1]!}
        y={floors.top}
        width={roomWidth}
        height={160}
        light="#ff93a6"
        fold="#ea6f8b"
      >
        <TubaPlayer />
      </Curtain>
      <Curtain
        turn={3}
        answer={words.zeroRows}
        x={columns[2]!}
        y={floors.top}
        width={roomWidth}
        height={160}
        light="#8fe0c4"
        fold="#63c3a6"
      >
        <g transform="translate(46 0)">
          <Knitter />
        </g>
      </Curtain>
      <Curtain
        turn={4}
        answer={words.zeroRows}
        x={590}
        y={floors.yours}
        width={roomWidth}
        height={205}
        light="#ffa860"
        fold="#ec8340"
      >
        <Giraffe />
      </Curtain>
      <Curtain
        turn={5}
        answer={words.zeroRows}
        x={columns[0]!}
        y={floors.low}
        width={roomWidth}
        height={150}
        light="#b9a7ff"
        fold="#957fe6"
      >
        <Dancers />
      </Curtain>
      <Curtain
        turn={6}
        answer={words.zeroRows}
        x={columns[1]!}
        y={floors.low}
        width={roomWidth}
        height={150}
        light="#8ad4f0"
        fold="#5fb2d6"
      >
        <Bather />
      </Curtain>
      <Curtain
        turn={7}
        answer={words.zeroRows}
        x={columns[2]!}
        y={floors.low}
        width={roomWidth}
        height={150}
        light="#ffd166"
        fold="#efb13f"
      >
        <Gardener />
      </Curtain>
      <Walls />
      <Scarf x={792} y={452} length={176} />
      <Pavement />
    </svg>
  );
}
