const pen = {
  stroke: '#1e1633',
  strokeWidth: 3.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
const line = { ...pen, fill: 'none' } as const;

function Ada() {
  return (
    <>
      <path fill="#ffc94d" d="M0 0h80v80H0z" />
      <path fill="#1e1633" d="M18 62C4 48 6 18 28 12c8-8 30-6 34 4 16 8 16 34 4 46z" />
      <path fill="#b8734f" d="M24 34q0-16 17-16t17 16v10q0 18-17 18T24 44zM32 56h18v14H32z" />
      <path fill="#e8476a" d="M14 80q2-14 18-15 9 8 18 0 16 1 18 15z" />
      <path {...line} d="M33 38v2M49 38v2M34 49q7 6 14 0M28 32q5-4 9-1M45 31q5-3 9 1" />
    </>
  );
}

function Emil() {
  return (
    <>
      <path fill="#ff9f5a" d="M0 0h80v80H0z" />
      <path fill="#f1c7a3" d="M22 32q0-16 19-16t19 16v12q0 18-19 18T22 44z" />
      <path
        fill="#8a3d22"
        d="M20 34q-4-22 18-24 26-2 24 22l-6-8q-16 4-28-4zM22 42q6 6 12 4h14q8 2 12-4v8q-2 18-19 18T22 50z"
      />
      <path fill="#2b5c93" d="M12 80q4-14 20-14h18q16 0 20 14z" />
      <path {...line} d="M33 36v2M49 36v2M36 53q5 3 10 0" />
      <path fill="#ffc94d" {...pen} strokeWidth="2.5" d="M58 14l5 2-8 26-4-2z" />
    </>
  );
}

function Vera() {
  return (
    <>
      <path fill="#8ad4f0" d="M0 0h80v80H0z" />
      <path fill="#b9b3d9" d="M20 70V34q0-22 21-22t21 22v36z" />
      <path fill="#f3d6c0" d="M25 34q4-12 16-12t16 12v10q0 18-16 18T25 44zM34 56h14v14H34z" />
      <path fill="#b9b3d9" d="M25 36q2-16 16-18 14 2 16 18-12-2-16-10-4 8-16 10z" />
      <path fill="#1d6b5d" d="M14 80q2-14 18-14 9 8 18 0 16 0 18 14z" />
      <circle cx="33" cy="41" r="8" fill="#fff" {...pen} />
      <circle cx="50" cy="41" r="8" fill="#fff" {...pen} />
      <path {...line} d="M33 41v1M50 41v1M41 40h1M37 55h9" />
    </>
  );
}

function SmallRobot() {
  return (
    <>
      <path fill="#b9a7ff" d="M0 0h80v80H0z" />
      <path {...line} d="M40 22V10M36 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0" />
      <path fill="#f4f1ff" {...pen} d="M16 22h48v36H16z" />
      <path fill="#1e1633" d="M23 30h34v17H23z" />
      <path fill="#8fe0c4" d="M29 35h7v7h-7zM45 35h7v7h-7z" />
      <path {...line} d="M32 53h16M10 34v12M70 34v12M28 58v10h24V58" />
    </>
  );
}

const residents: [start: string, Face: () => React.ReactNode][] = [
  ['Ada', Ada],
  ['Emil', Emil],
  ['Vera', Vera],
];

/** The demo has three residents. Everything that comes in with an API key is the robot. */
export function Face({ actor }: { actor: string }) {
  const Drawing = residents.find(([start]) => actor.startsWith(start))?.[1] ?? SmallRobot;
  return (
    <svg className="face" viewBox="0 0 80 80" aria-hidden="true">
      <Drawing />
    </svg>
  );
}

/**
 * The assistant asking for a key. Reading only, it keeps its hands behind its back.
 * Allowed to write, it gets its arms and a pencil.
 */
export function Robot({ canWrite }: { canWrite: boolean }) {
  return (
    <svg className="robot" viewBox="0 0 320 190" data-writes={canWrite} aria-hidden="true">
      <path fill="#7c3850" d="M196 20h92v170h-92z" />
      <path fill="#572540" d="M206 30h72v160h-72z" />
      <path fill="#ffc94d" d="M206 30h72v160h-72z" opacity="0.9" />
      <path className="ink" d="M196 190V20h92v170M206 190V30h72v160" />
      <path fill="#1e1633" opacity="0.18" d="M58 180h104v10H50z" />

      <g className="robot-arms">
        <path {...line} strokeWidth="9" d="M78 112Q48 108 46 78M150 112q30-6 34-38" />
        <circle cx="46" cy="74" r="8" fill="#f4f1ff" {...pen} />
        <path fill="#f58b3c" {...pen} d="M176 78l22-46 12 6-22 46z" />
        <path fill="#1e1633" d="M176 78l12 6-15 12z" />
        <circle cx="184" cy="70" r="8" fill="#f4f1ff" {...pen} />
      </g>

      <path fill="#b9a7ff" {...pen} d="M78 96h72v62H78z" />
      <path fill="#957fe6" d="M132 98h16v58h-16z" />
      <path {...line} d="M92 158v22h-10M136 158v22h10" strokeWidth="7" />
      <path
        fill="#ffc94d"
        {...pen}
        d="M108 118a8 8 0 1 1 10 8l3 14h-14l3-14a8 8 0 0 1-2-8"
        strokeWidth="2.5"
      />

      <g className="robot-head">
        <path {...line} d="M114 30V14M108 11a6 6 0 1 1 12 0 6 6 0 1 1-12 0" />
        <path fill="#f4f1ff" {...pen} d="M72 30h84v58H72z" />
        <path fill="#cfc8ea" d="M138 32h16v54h-16z" />
        <path fill="#1e1633" d="M82 40h60v28H82z" />
        <g className="robot-eyes">
          <circle cx="98" cy="54" r="7" fill="#8fe0c4" />
          <circle cx="126" cy="54" r="7" fill="#8fe0c4" />
        </g>
        <path {...line} d="M102 78q12 7 24 0" />
      </g>
    </svg>
  );
}

/** The intercom by the front door. The button of whoever did something last is lit. */
export function Intercom({ last, assistants }: { last: string | undefined; assistants: string }) {
  const buttons = [
    { actor: 'Ada', label: 'Ada', y: 26 },
    { actor: 'Emil', label: 'Emil', y: 62 },
    { actor: 'Vera', label: 'Vera', y: 98 },
    { actor: 'API key', label: assistants, y: 134 },
  ];
  return (
    <svg className="intercom" viewBox="0 0 390 176" aria-hidden="true">
      <path fill="#b04a3f" d="M0 0h390v176H0z" />
      <path
        className="ink thin"
        d="M14 22h26M28 34h24M346 20h28M338 32h24M10 120h26M24 132h24M350 130h26M340 142h24M20 70h18M356 76h20"
      />
      <path fill="#1e1633" opacity="0.35" d="M76 14h262v164H76z" />
      <path fill="#cfc8ea" {...pen} d="M64 6h262v164H64z" />
      <path fill="#b3aad6" d="M312 8h12v160h-12zM66 158h258v10H66z" />
      <path {...line} strokeWidth="5" d="M84 36h62M84 52h62M84 68h62M84 84h62M84 100h62" />
      <circle cx="115" cy="138" r="11" fill="#ffc94d" {...pen} />
      {buttons.map(({ actor, label, y }) => (
        <g key={actor}>
          <path fill="#fff" {...pen} strokeWidth="2.5" d={`M172 ${y - 12}h104v26H172z`} />
          <text className="intercom-name" x="181" y={y + 7}>
            {label}
          </text>
          <circle
            cx="297"
            cy={y + 1}
            r="10"
            fill={last?.startsWith(actor) ? '#ff5577' : '#6b6288'}
            {...pen}
          />
        </g>
      ))}
    </svg>
  );
}
