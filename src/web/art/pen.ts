export type Point = [x: number, y: number];

/** The same line always bends the same way, so the drawing is stable between renders. */
function bend(...numbers: number[]): number {
  const mixed = numbers.reduce((sum, value) => sum * 31 + value * 17, 7);
  const wave = Math.sin(mixed) * 43758.5453;
  return (wave - Math.floor(wave)) * 2 - 1;
}

/** A ruler line as an architect draws it: slightly bowed and running a little past the corner. */
export function rule([x1, y1]: Point, [x2, y2]: Point, past = 5): string {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
  const bow = bend(x1, y1, x2, y2) * Math.min(3, length / 90);
  const middle: Point = [(x1 + x2) / 2 - dy * bow, (y1 + y2) / 2 + dx * bow];
  const start: Point = [x1 - dx * past, y1 - dy * past];
  const end: Point = [x2 + dx * past, y2 + dy * past];
  return `M${at(start)}Q${at(middle)} ${at(end)}`;
}

export function ruleBox(x: number, y: number, width: number, height: number, past = 5): string {
  const [left, top, right, bottom] = [x, y, x + width, y + height];
  return [
    rule([left, top], [right, top], past),
    rule([right, top], [right, bottom], past),
    rule([right, bottom], [left, bottom], past),
    rule([left, bottom], [left, top], past),
  ].join('');
}

export const polygon = (...points: Point[]) => `M${points.map(at).join('L')}Z`;

const at = (point: Point) => point.map((value) => Math.round(value * 10) / 10).join();
