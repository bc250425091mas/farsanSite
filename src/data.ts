export const stocks = [
  ["OGDC", "Oil & Gas Dev.", "231.48", 2.34, 18.52],
  ["PPL", "Pakistan Petroleum", "182.75", -1.12, 12.15],
  ["HBL", "Habib Bank", "168.20", 1.87, 9.13],
  ["SYS", "Systems Limited", "545.60", 3.26, 7.43],
  ["MEBL", "Meezan Bank", "254.10", -0.68, 8.61],
  ["LUCK", "Lucky Cement", "354.90", 1.52, 10.77],
  ["KEL", "K-Electric", "5.42", 4.23, 82.46],
  ["WTL", "WorldCall Telecom", "1.35", -2.17, 64.18],
  ["HUBC", "Hub Power", "145.24", 2.86, 42.55],
  ["BOP", "Bank of Punjab", "13.56", 1.34, 36.29],
  ["PSO", "Pakistan State Oil", "382.17", -1.93, 29.13],
  ["FFC", "Fauji Fertilizer", "408.64", -0.92, 20.18],
] as const;
export type Stock = (typeof stocks)[number];
export const indices = [
  { name: "KSE-100", value: 123482.16, change: 1284.32, volume: "648.52M" },
  { name: "KSE-30", value: 37514.12, change: 272.21, volume: "216.35M" },
  { name: "KMI-30", value: 186127.43, change: -712.53, volume: "319.18M" },
  { name: "All Share", value: 76742.31, change: 634.42, volume: "872.45M" },
];
export const periods = ["1D", "1W", "1M", "3M", "1Y"];
export function formatted(x: number, places = 2) {
  return x.toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
}
export function noise(i: number) {
  const n = Math.sin(i * 872.34 + 2) * 38742;
  return n - Math.floor(n);
}
// Interpolate a fixed illustrative session with deterministic intraday variation.
export function series(seed: number, n: number, small = false) {
  const path = [
    0, 4, 16, 8, 23, 24, 12, 19, 9, 7, -3, 4, 25, 31, 36, 27, 33, 53, 54, 63,
    50, 48, 33, 40, 35, 39, 57, 52, 64, 79, 72, 87, 90, 77, 84, 82, 97, 100,
  ];
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const p = t * (path.length - 1);
    const j = Math.floor(p);
    const y = path[j] + (p - j) * ((path[j + 1] ?? 100) - path[j]);
    const detail =
      (noise(i + seed * 7) - 0.5) * 10 +
      Math.sin(i * 1.43) * 2.2 +
      Math.sin(i * 0.82) * 2.6;
    const variant =
      seed === 0
        ? 0
        : (Math.sin(t * 13 + seed) * 21 + Math.cos(t * 22 + seed * 7) * 23) *
          Math.sin(t * Math.PI);
    return i === 0 || i === n - 1
      ? t * 100
      : y + variant + detail * (small ? 3 : 1);
  });
}

export function chartSeries(seed: number, down: boolean) {
  const raw = series(seed, 241);
  const scale = Math.min(1, 18 / Math.abs(Math.min(...raw)));
  return raw.map((v) => {
    const scaled = v < 0 ? v * scale : v;
    return down ? 100 - scaled : scaled;
  });
}

export const sectorsShown = [
  "Banks",
  "Oil & gas",
  "Technology",
  "Cement",
  "Power",
  "Oil marketing",
  "Fertilizer",
  "Telecom",
];

export const sectorMoves: Record<string, number[]> = {
  "1D": [1.82, 1.24, 2.16, -0.78, 0.94, -1.13, 0.57, -0.46],
  "1W": [2.57, -1.67, 4.38, -1.08, 2.06, 0.48, -2.7, 3.24],
  "1M": [6.58, 2.97, 5.67, 1.27, -1.47, 3.42, -4.36, 1.2],
};
