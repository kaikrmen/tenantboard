/** Each letter is drawn as bent glass tube: one round-ended stroke on a 100-unit x-height. */
const tubes: [path: string, width: number][] = [
  ['M28-138V-30Q28-2 56-2H64M2-100H62', 78],
  ['M4-52H98A47 50 0 1 0 84-16', 112],
  ['M10-100V0M10-54A40 46 0 0 1 90-54V0', 108],
  ['M98-50A46 50 0 1 1 6-50A46 50 0 1 1 98-50M98-100V0', 116],
  ['M10-100V0M10-54A40 46 0 0 1 90-54V0', 108],
  ['M28-138V-30Q28-2 56-2H64M2-100H62', 84],
  ['M10-150V0M10-50A46 50 0 1 1 102-50A46 50 0 1 1 10-50', 116],
  ['M6-50A47 50 0 1 1 100-50A47 50 0 1 1 6-50', 112],
  ['M98-50A46 50 0 1 1 6-50A46 50 0 1 1 98-50M98-100V0', 116],
  ['M10-100V0M10-50Q14-98 58-98', 68],
  ['M98-50A46 50 0 1 1 6-50A46 50 0 1 1 98-50M98-150V0', 104],
];

const letters = tubes.map(([path], index) => ({
  path,
  x: tubes.slice(0, index).reduce((sum, [, width]) => sum + width, 0),
}));

export const signWidth = tubes.reduce((sum, [, width]) => sum + width, 0);

/** The neon lettering, with its origin on the baseline. The glow is drawn, not filtered. */
export function Sign() {
  return (
    <g className="sign" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {letters.map(({ path, x }) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path className="tube-off" d={path} />
          <g className="tube-on">
            <path className="glow wide" d={path} />
            <path className="glow" d={path} />
            <path className="tube" d={path} />
            <path className="gas" d={path} />
          </g>
        </g>
      ))}
    </g>
  );
}

/** The sign on its own, for the roof of the board page. */
export function SignLogo() {
  return (
    <svg
      className="sign-logo"
      viewBox={`-24 -176 ${signWidth + 40} 206`}
      role="img"
      aria-label="tenantboard"
    >
      <Sign />
    </svg>
  );
}
