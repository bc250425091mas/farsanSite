import { noise, stocks, type Stock } from "./data";
import { metrics } from "./model";

export const flows = [
  ["Foreign corporates", 925, 810],
  ["Foreign individuals", 132, 87],
  ["Overseas Pakistanis", 451, 514],
  ["Banks", 842, 876],
  ["Mutual funds", 1294, 1416],
  ["Individuals", 2116, 2042],
  ["Other local", 532, 547],
] as const;

// Shared sample calendar, newest first. Stock charts also need a year of prices
// and enough earlier sessions to calculate moving averages.
export const historySessions = 339;
const sessionDates: string[] = [];
for (
  const d = new Date("2025-06-17T00:00:00Z");
  sessionDates.length < historySessions;
  d.setUTCDate(d.getUTCDate() - 1)
) {
  const iso = d.toISOString().slice(0, 10);
  if (
    d.getUTCDay() % 6 &&
    !["2025-06-06", "2025-06-09", "2025-05-01"].includes(iso)
  )
    sessionDates.push(iso);
}
export const reportDates = sessionDates.slice(0, 20);
const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export function session(day: number, full = false) {
  return (full ? fullDate : shortDate).format(new Date(sessionDates[day]));
}

export function settlement(stock: Stock, day: number) {
  const m = metrics(stock);
  const seed = stocks.indexOf(stock) * 100;
  // Reuse the same ratios as the stock and homepage for the latest report.
  const ratioAt = (offset: number) =>
    offset === 0
      ? m.ratio
      : (m.prior[20 - offset] ?? Math.round(29 + noise(seed + offset) * 39));
  const avg =
    Array.from({ length: 20 }, (_, i) => ratioAt(day + i + 1)).reduce(
      (sum, v) => sum + v,
      0,
    ) / 20;
  const traded =
    day === 0
      ? m.traded
      : Math.round(m.traded * (0.6 + noise(2000 + seed + day) * 0.85) * 100) /
        100;
  const ratio = ratioAt(day);
  return {
    stock,
    traded,
    settled: (traded * ratio) / 100,
    ratio,
    avg,
    delta: ratio - avg,
  };
}

type Flow = readonly [string, number, number];
export function activity(day: number, foreign: boolean) {
  const data: Flow[] = flows.map(([name, buy, sell], i) => {
    if (!day) return [name, buy, sell];
    const seed = 4000 + day * 20 + i * 2;
    return [
      name,
      Math.round(buy * (0.8 + noise(seed) * 0.4)),
      Math.round(sell * (0.8 + noise(seed + 1) * 0.4)),
    ];
  });
  // Every sample purchase has a counterparty across the two reports.
  const balance = data.reduce((sum, [, buy, sell]) => sum + buy - sell, 0);
  const [name, buy, sell] = data[6];
  data[6] = [name, buy + Math.max(0, -balance), sell + Math.max(0, balance)];
  const groups = foreign ? data.slice(0, 3) : data.slice(3);
  const purchases = groups.reduce((sum, [, buy]) => sum + buy, 0);
  const sales = groups.reduce((sum, [, , sell]) => sum + sell, 0);
  return { groups, purchases, sales, net: purchases - sales };
}
