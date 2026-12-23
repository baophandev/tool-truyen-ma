/**
 * Bộ dựng hình của phong cách bóng đen: mọi khối cơ thể là một "dải mềm" (ribbon)
 * có bán kính thay đổi dọc theo đường cong, nên khớp nối không bao giờ gãy cạnh.
 */
export interface Pt {
  x: number;
  y: number;
}

/** [x, y, bán kính] */
export type RibbonPoint = [number, number, number];

const f = (n: number) => n.toFixed(1);

function catmullRom(points: number[][], steps: number): number[][] {
  const p = [points[0], ...points, points[points.length - 1]];
  const out: number[][] = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(
        b.map(
          (_, j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
        )
      );
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

const circle = (x: number, y: number, r: number) =>
  `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1,0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1,0 ${f(-r * 2)},0Z`;

/** Dải mềm đi qua các điểm. cap: bo tròn đầu/cuối. Trả về nhiều subpath trong một chuỗi `d`. */
export function ribbon(points: RibbonPoint[], cap: "both" | "start" | "none" = "both"): string {
  const s = catmullRom(points, 8);
  const left: string[] = [];
  const right: string[] = [];
  s.forEach(([x, y, r], i) => {
    const a = s[Math.max(0, i - 1)];
    const b = s[Math.min(s.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    left.push(`${f(x + nx * r)},${f(y + ny * r)}`);
    right.push(`${f(x - nx * r)},${f(y - ny * r)}`);
  });
  let d = `M${left.join("L")}L${right.reverse().join("L")}Z`;
  const first = points[0];
  const last = points[points.length - 1];
  if (cap !== "none") d += circle(...first);
  if (cap === "both") d += circle(...last);
  return d;
}

/** Khối kín, mép mềm, đi qua mọi điểm. */
export function blob(points: [number, number][]): string {
  const n = points.length;
  const s = catmullRom([points[n - 1], ...points, points[0], points[1]], 8).slice(8, -8);
  return `M${s.map(([x, y]) => `${f(x)},${f(y)}`).join("L")}Z`;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** Dãy số giả ngẫu nhiên cố định theo hạt giống: xem lại hay xuất phim đều ra cùng một hình. */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
