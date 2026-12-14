import type { Status } from '../../shared/contract.js';

/** A pendant lamp. Its light is a second shape, so switching it on only changes opacity. */
export function Lamp() {
  return (
    <svg className="lamp" viewBox="0 0 120 70" aria-hidden="true">
      <path className="ink" d="M60 0v26" />
      <path fill="#3a2c5c" d="M16 58Q20 26 60 26T104 58Z" />
      <path className="lamp-shade" fill="#ffc94d" d="M16 58Q20 26 60 26T104 58Z" />
      <path fill="#1e1633" opacity="0.22" d="M78 28Q102 34 104 58H82Q86 40 78 28Z" />
      <path className="ink" d="M16 58Q20 26 60 26T104 58Z" />
      <path className="lamp-bulb" fill="#fff3cf" d="M44 60a16 10 0 0 0 32 0z" />
    </svg>
  );
}

function Boxes() {
  return (
    <>
      <path fill="#d9a565" d="M14 60h74v52H14zM98 74h58v38H98zM30 20h56v40H30z" />
      <path fill="#b27f42" d="M70 60h18v52H70zM138 74h18v38h-18zM70 20h16v40H70z" />
      <path fill="#f4e2bd" d="M46 60h10v22H46zM122 74h9v15h-9zM54 20h9v17h-9z" />
      <path
        className="ink"
        d="M14 60h74v52H14zM98 74h58v38H98zM30 20h56v40H30zM24 100h18M108 102h14"
      />
      <path fill="#e8476a" d="M176 112V42q0-12 11-12t11 12v70z" />
      <path fill="#b32a50" d="M188 112V30q10 1 10 12v70z" />
      <path className="ink" d="M176 112V42q0-12 11-12t11 12v70zM176 56h22M176 98h22" />
      <path className="ink" d="M187 42a4 4 0 1 1-1 0" />
    </>
  );
}

function Stove() {
  return (
    <>
      <path fill="#f4f1ff" d="M40 50h92v62H40z" />
      <path fill="#cfc8ea" d="M112 50h20v62h-20z" />
      <path fill="#1e1633" d="M52 68h64v34H52z" />
      <path
        className="stove-fire"
        fill="#ffc94d"
        d="M62 98q-6-14 8-24 0 10 7 10 5-4 3-12 14 12 8 26zM92 98q-2-10 6-16 0 8 5 8 5 4 1 8z"
      />
      <path className="ink" d="M40 50h92v62H40zM52 68h64v34H52zM54 59h1M66 59h1M78 59h1" />
      <path fill="#2f8f8b" d="M56 24h52v26H56z" />
      <path fill="#1f6b69" d="M94 24h14v26H94z" />
      <path className="ink" d="M56 24h52v26H56zM56 32H44M108 32h12" />
      <g className="pot-lid">
        <path fill="#3aa39d" d="M52 24q4-12 30-12t30 12z" />
        <path className="ink" d="M52 24q4-12 30-12t30 12zM82 12V6" />
      </g>
      <path fill="#7a3d4f" d="M158 112V70h50v42h-8V96h-34v16z" />
      <path
        className="ink"
        d="M158 112V70h50v42h-8V96h-34v16zM170 70V56h24v14M194 60q9 0 7 5t-7 3"
      />
    </>
  );
}

function Telescope() {
  return (
    <>
      <path className="ink" d="M112 62L86 112M112 62l28 50M112 62v50M98 90h30" />
      <path fill="#ffc94d" d="M62 72l84-44 12 22-84 44z" />
      <path fill="#c98a1b" d="M69 84l84-44 5 10-84 44z" />
      <path fill="#8fd0d6" d="M146 28l14-6 16 30-12 8z" />
      <path
        className="ink"
        d="M62 72l84-44 12 22-84 44zM146 28l14-6 16 30-12 8zM92 56l12 23M52 84l14-8 6 11-14 8z"
      />
      <path fill="#d8664f" d="M186 112V84h34v28z" />
      <path fill="#a9434a" d="M208 112V84h12v28z" />
      <path className="ink" d="M186 112V84h34v28zM182 84h42" />
      <path
        fill="#2f8f77"
        d="M203 84c-18-4-20-20-14-28 12 4 15 16 14 28zM203 84c-2-18 6-30 16-32 4 12-4 26-16 32z"
      />
      <path
        className="ink"
        d="M203 84c-18-4-20-20-14-28 12 4 15 16 14 28zM203 84c-2-18 6-30 16-32 4 12-4 26-16 32z"
      />
    </>
  );
}

function Bed() {
  return (
    <>
      <path fill="#7a3d4f" d="M18 34h14v78H18zM196 62h14v50h-14z" />
      <path fill="#f4f1ff" d="M32 62h60q10 0 10 12v16H32z" />
      <path fill="#cfc8ea" d="M32 80h70v10H32z" />
      <path fill="#4f6fd0" d="M74 72q60-14 122 0v28H74z" />
      <path fill="#3850a3" d="M74 90h122v12H74z" />
      <path fill="#ffc94d" d="M100 70q8-2 14-2v34h-14zM150 67q8 0 14 2v33h-14z" />
      <path
        className="ink"
        d="M18 34h14v78H18zM196 62h14v50h-14zM32 62h60q10 0 10 10M74 72q60-14 122 0v30H32V62"
      />
      <g className="sleeper">
        <path
          fill="#1e1633"
          d="M118 70c-2-18 18-28 36-24 14 2 22 12 20 24zM118 66c-12 4-24-2-22-12l-2-10 9 5 7-1 7-6 2 10c4 4 4 10-1 14z"
        />
        <path
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
          strokeLinecap="round"
          d="M100 58q3 2 6 0M110 57q3 2 6 0"
        />
      </g>
      <path
        className="zed"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M128 30h10l-10 11h10M146 12h13l-13 14h13"
      />
    </>
  );
}

const furniture = { backlog: Boxes, doing: Stove, review: Telescope, done: Bed };

/** Things waiting in boxes, something on the stove, a closer look, and bed. */
export function Furniture({ status }: { status: Status }) {
  const Drawing = furniture[status];
  return (
    <svg className="furniture" viewBox="0 0 236 114" aria-hidden="true">
      <Drawing />
    </svg>
  );
}
